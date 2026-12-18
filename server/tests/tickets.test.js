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
  });
  const a = request.agent(app);
  await a.post("/api/auth/login").send({ email, password: "Password123!" });
  return a;
};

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

const createAdminAndLogin = async (email) => {
  await User.create({
    name: "Admin",
    email,
    password: "Password123!",
    role: "admin",
    isActive: true,
  });
  const a = request.agent(app);
  await a.post("/api/auth/login").send({ email, password: "Password123!" });
  return a;
};

describe("Tickets", () => {
  const customerEmail = `cust${Date.now()}@example.com`;
  const otherCustomerEmail = `other${Date.now()}@example.com`;
  const agentEmail = `agt${Date.now()}@example.com`;
  const adminEmail = `adm${Date.now()}@example.com`;

  let customerAgent;
  let otherCustomerAgent;
  let agentAgent;
  let adminAgent;

  beforeAll(async () => {
    customerAgent = await createCustomerAndLogin(customerEmail);
    otherCustomerAgent = await createCustomerAndLogin(otherCustomerEmail);
    agentAgent = await createAgentAndLogin(agentEmail);
    adminAgent = await createAdminAndLogin(adminEmail);
  });

  test("a customer sees only their own tickets", async () => {
    await Ticket.create({
      subject: "Customer own ticket",
      description: "belonging to customer",
      customer: new mongoose.Types.ObjectId(),
    });
  });

  test("agents and admins see all tickets", async () => {
    const res = await agentAgent.get("/api/tickets");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const res2 = await adminAgent.get("/api/tickets");
    expect(res2.status).toBe(200);
    expect(res2.body.success).toBe(true);
  });

  test("a customer gets 403 on another customer's ticket", async () => {
    const ticket = await Ticket.create({
      subject: "Other customer ticket",
      description: "not yours",
      customer: new mongoose.Types.ObjectId(),
    });
    const res = await customerAgent.get(`/api/tickets/${ticket._id}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test("a customer gets 403 on another customer's messages", async () => {
    const ticket = await Ticket.create({
      subject: "Ticket for messages",
      description: "desc",
      customer: new mongoose.Types.ObjectId(),
    });
    const res = await customerAgent.get(`/api/tickets/${ticket._id}/messages`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test("a customer cannot set priority, status or assignedAgent on create", async () => {
    const res = await customerAgent.post("/api/tickets").send({
      subject: "Trying to set fields",
      description: "desc",
      priority: "urgent",
      status: "resolved",
      assignedAgent: new mongoose.Types.ObjectId(),
    });
    // Created successfully but fields should be ignored (server defaults).
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.priority).toBe("medium");
    expect(res.body.data.status).toBe("open");
    expect(res.body.data.assignedAgent).toBeNull();
  });

  test("an agent cannot change subject or description but an admin can", async () => {
    const ticket = await Ticket.create({
      subject: "Original subject",
      description: "Original description",
      customer: new mongoose.Types.ObjectId(),
      status: "open",
    });

    // Agent tries to change subject/description.
    const agentRes = await agentAgent
      .patch(`/api/tickets/${ticket._id}`)
      .send({ subject: "Changed by agent", description: "Changed desc by agent" });
    expect(agentRes.status).toBe(403);
    expect(agentRes.body.success).toBe(false);

    // Admin can change subject/description.
    const adminRes = await adminAgent
      .patch(`/api/tickets/${ticket._id}`)
      .send({ subject: "Changed by admin", description: "Changed desc by admin" });
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.success).toBe(true);
    expect(adminRes.body.data.subject).toBe("Changed by admin");
    expect(adminRes.body.data.description).toBe("Changed desc by admin");
  });

  test("resolvedAt is set on resolve and cleared on reopen", async () => {
    const ticket = await Ticket.create({
      subject: "Resolve lifecycle",
      description: "desc",
      customer: new mongoose.Types.ObjectId(),
      status: "open",
    });

    const resolved = await adminAgent
      .patch(`/api/tickets/${ticket._id}`)
      .send({ status: "resolved" });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.resolvedAt).not.toBeNull();

    const reopened = await adminAgent
      .patch(`/api/tickets/${ticket._id}`)
      .send({ status: "open" });
    expect(reopened.status).toBe(200);
    expect(reopened.body.data.resolvedAt).toBeNull();
  });

  test("invalid filter values return 400", async () => {
    const res = await agentAgent.get("/api/tickets?status=invalid");
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);

    const res2 = await agentAgent.get("/api/tickets?priority=invalid");
    expect(res2.status).toBe(400);
    expect(res2.body.success).toBe(false);

    const res3 = await agentAgent.get("/api/tickets?assignedAgent=not-an-id");
    expect(res3.status).toBe(400);
    expect(res3.body.success).toBe(false);
  });

  test("assignedAgent must be a real active agent", async () => {
    const ticket = await Ticket.create({
      subject: "Assign ticket",
      description: "desc",
      customer: new mongoose.Types.ObjectId(),
      status: "open",
    });

    // Non-agent user id should fail.
    const customer = await User.create({
      name: "Not Agent",
      email: `notagent${Date.now()}@example.com`,
      password: "Password123!",
      role: "customer",
    });
    const res = await adminAgent
      .patch(`/api/tickets/${ticket._id}`)
      .send({ assignedAgent: customer._id });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("a customer can update subject and description on their own open ticket", async () => {
    const ticket = await Ticket.create({
      subject: "Customer updatable",
      description: "original desc",
      customer: new mongoose.Types.ObjectId(),
      status: "open",
    });
    // We need the ticket's customer to be the logged-in customer. Recreate properly.
    await Ticket.deleteMany({});
    const custUser = await User.findOne({ email: customerEmail });
    const t2 = await Ticket.create({
      subject: "Customer updatable",
      description: "original desc",
      customer: custUser._id,
      status: "open",
    });
    const res = await customerAgent
      .patch(`/api/tickets/${t2._id}`)
      .send({ subject: "New subject", description: "New desc" });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.subject).toBe("New subject");
    expect(res.body.data.description).toBe("New desc");
  });
});
