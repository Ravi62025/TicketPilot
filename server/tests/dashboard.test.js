const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../src/app");
const User = require("../src/models/User");
const Ticket = require("../src/models/Ticket");

let mongod;
let agent;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri();
  process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-key-at-least-32-chars!!";
  process.env.NODE_ENV = "test";
  process.env.CLIENT_URL = "http://localhost:5173";
  process.env.GEMINI_API_KEY = "test-key";
  process.env.AI_MODEL = "test-model";
  process.env.GENERATION_MODEL = "test-model";
  process.env.EMBEDDING_MODEL = "test-model";
  await mongoose.connect(mongod.getUri());
  agent = request.agent(app);
});

afterAll(async () => {
  await mongoose.connection.close();
  if (mongod) await mongod.stop();
});

// Create a customer directly in the DB and log in.
const createCustomerAndLogin = async (email) => {
  await User.create({
    name: "Customer",
    email,
    password: "Password123!",
    role: "customer",
    isActive: true,
  });
  const a = request.agent(app);
  await a.post("/api/auth/login").send({ email, password: "Password123!" });
  return a;
};

// Create an agent directly in the DB and log in.
const createAgentAndLogin = async (email) => {
  await User.create({
    name: "Agent",
    email,
    password: "Password123!",
    role: "agent",
    isActive: true,
  });
  const a = request.agent(app);
  await a.post("/api/auth/login").send({ email, password: "Password123!" });
  return a;
};

describe("Dashboard summary", () => {
  const customerEmail = `dcust${Date.now()}@example.com`;
  const agentEmail = `dagent${Date.now()}@example.com`;
  let customerAgent;
  let agentAgent;
  let customerId;
  let agentId;

  beforeAll(async () => {
    customerAgent = await createCustomerAndLogin(customerEmail);
    agentAgent = await createAgentAndLogin(agentEmail);

    // Resolve the logged-in user IDs so we can create tickets owned by them.
    const customerUser = await User.findOne({ email: customerEmail });
    const agentUser = await User.findOne({ email: agentEmail });
    customerId = customerUser._id;
    agentId = agentUser._id;

    // Customer's own tickets across several statuses.
    await Ticket.create([
      {
        subject: "Customer open ticket",
        description: "desc",
        customer: customerId,
        status: "open",
        priority: "medium",
        category: "billing",
        sentiment: "negative",
      },
      {
        subject: "Customer open ticket 2",
        description: "desc",
        customer: customerId,
        status: "open",
        priority: "high",
        category: "technical",
        sentiment: "negative",
      },
      {
        subject: "Customer in progress ticket",
        description: "desc",
        customer: customerId,
        status: "in_progress",
        priority: "medium",
        category: "billing",
        sentiment: "neutral",
      },
      {
        subject: "Customer resolved ticket",
        description: "desc",
        customer: customerId,
        status: "resolved",
        priority: "low",
        category: "general",
        sentiment: "positive",
      },
      {
        subject: "Customer closed ticket",
        description: "desc",
        customer: customerId,
        status: "closed",
        priority: "low",
        category: "general",
        sentiment: "positive",
      },
    ]);

    // Agent's assigned tickets (agent is the assignedAgent).
    await Ticket.create([
      {
        subject: "Agent assigned open ticket",
        description: "desc",
        customer: customerId,
        assignedAgent: agentId,
        status: "open",
        priority: "high",
        category: "technical",
        sentiment: "negative",
        assignedByAgent: true,
      },
      {
        subject: "Agent assigned in progress ticket",
        description: "desc",
        customer: customerId,
        assignedAgent: agentId,
        status: "in_progress",
        priority: "medium",
        category: "billing",
        sentiment: "negative",
      },
      {
        subject: "Agent assigned resolved ticket",
        description: "desc",
        customer: customerId,
        assignedAgent: agentId,
        status: "resolved",
        priority: "low",
        category: "general",
        sentiment: "positive",
      },
      // Another customer's ticket assigned to the same agent — should count too.
      {
        subject: "Other customer's ticket assigned to agent",
        description: "desc",
        customer: customerId,
        assignedAgent: agentId,
        status: "open",
        priority: "urgent",
        category: "billing",
        sentiment: "negative",
      },
    ]);
  });

  test("customer gets correct counts by status", async () => {
    const res = await customerAgent.get("/api/dashboard/summary");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toBe("customer");
    expect(res.body.data.counts.open).toBe(2);
    expect(res.body.data.counts.in_progress).toBe(1);
    expect(res.body.data.counts.resolved).toBe(1);
    expect(res.body.data.counts.closed).toBe(1);
    expect(Array.isArray(res.body.data.recentTickets)).toBe(true);
    expect(res.body.data.recentTickets.length).toBeLessThanOrEqual(5);
  });

  test("agent gets correct counts of assigned tickets by status", async () => {
    const res = await agentAgent.get("/api/dashboard/summary");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toBe("agent");
    expect(res.body.data.myTickets.open).toBe(2);
    expect(res.body.data.myTickets.in_progress).toBe(1);
    expect(res.body.data.myTickets.resolved).toBe(1);
    expect(res.body.data.myTickets.closed).toBe(0);
  });
});
