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

describe("Analytics", () => {
  const adminEmail = `aadmin${Date.now()}@example.com`;
  const customerEmail = `acust${Date.now()}@example.com`;
  let adminAgent;
  let customerAgent;

  beforeAll(async () => {
    adminAgent = await createAdminAndLogin(adminEmail);
    customerAgent = await createCustomerAndLogin(customerEmail);
  });

  test("analytics is admin only", async () => {
    const res = await customerAgent.get("/api/analytics");
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test("admin can access analytics and daily series is zero-filled", async () => {
    const res = await adminAgent.get("/api/analytics?range=7");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.range).toBe(7);
    expect(Array.isArray(res.body.data.daily)).toBe(true);
    expect(res.body.data.daily.length).toBe(7);
    // Zero-filled: every day has a count (0 when no tickets)
    res.body.data.daily.forEach((day) => {
      expect(typeof day.date).toBe("string");
      expect(typeof day.count).toBe("number");
    });
    expect(res.body.data.totals).toHaveProperty("all");
    expect(res.body.data.totals).toHaveProperty("open");
  });

  test("invalid range returns 400", async () => {
    const res = await adminAgent.get("/api/analytics?range=999");
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
