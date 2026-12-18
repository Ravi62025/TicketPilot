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

describe("Users API", () => {
  const adminEmail = `uadmin${Date.now()}@example.com`;
  const agentEmail = `uagt${Date.now()}@example.com`;
  let adminAgent;
  let agentAgent;

  beforeAll(async () => {
    adminAgent = await createAdminAndLogin(adminEmail);
    agentAgent = await createAgentAndLogin(agentEmail);
  });

  test("non-admins get 403", async () => {
    const res = await agentAgent.get("/api/users");
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);

    const res2 = await agentAgent.post("/api/users").send({
      name: "X",
      email: `x${Date.now()}@example.com`,
      password: "Password123!",
    });
    expect(res2.status).toBe(403);
  });

  test("an admin can create an agent; role is always agent", async () => {
    const res = await adminAgent.post("/api/users").send({
      name: "New Agent",
      email: `newagt${Date.now()}@example.com`,
      password: "Password123!",
      role: "admin", // should be ignored
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.role).toBe("agent");

    // Verify in DB
    const user = await User.findOne({ email: res.body.user.email });
    expect(user.role).toBe("agent");
  });

  test("an admin cannot deactivate themselves", async () => {
    const admin = await User.findOne({ email: adminEmail });
    const res = await adminAgent.patch(`/api/users/${admin._id}/status`).send({
      isActive: false,
    });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test("an admin cannot deactivate another admin", async () => {
    const otherAdmin = await User.create({
      name: "Other Admin",
      email: `uotheradmin${Date.now()}@example.com`,
      password: "Password123!",
      role: "admin",
      isActive: true,
    });
    const res = await adminAgent.patch(`/api/users/${otherAdmin._id}/status`).send({
      isActive: false,
    });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test("deactivating an agent unassigns their tickets", async () => {
    const agentToDeactivate = await User.create({
      name: "To Deactivate",
      email: `udeact${Date.now()}@example.com`,
      password: "Password123!",
      role: "agent",
      isActive: true,
    });
    const ticket = await Ticket.create({
      subject: "Assigned ticket",
      description: "desc",
      customer: new mongoose.Types.ObjectId(),
      assignedAgent: agentToDeactivate._id,
      status: "open",
    });

    const res = await adminAgent
      .patch(`/api/users/${agentToDeactivate._id}/status`)
      .send({ isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const updatedTicket = await Ticket.findById(ticket._id);
    expect(updatedTicket.assignedAgent).toBeNull();
  });
});
