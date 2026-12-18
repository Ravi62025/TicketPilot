const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../src/app");
const User = require("../src/models/User");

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

describe("Auth", () => {
  const baseUser = {
    name: "Test User",
    email: `reg${Date.now()}@example.com`,
    password: "Password123!",
  };

  test("register always creates a customer even if a role is sent", async () => {
    const res = await agent
      .post("/api/auth/register")
      .send({ ...baseUser, role: "admin" });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.role).toBe("customer");
    const cookie = res.headers["set-cookie"];
    expect(Array.isArray(cookie)).toBe(true);
    const tokenCookie = cookie.find((c) => c.startsWith("token="));
    expect(tokenCookie).toBeTruthy();
    expect(tokenCookie).toContain("HttpOnly");
  });

  test("duplicate email is rejected", async () => {
    await User.create({
      name: "Existing",
      email: baseUser.email,
      password: "Password123!",
      role: "customer",
    });
    const res = await agent.post("/api/auth/register").send(baseUser);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("login sets an httpOnly cookie", async () => {
    await User.create({
      name: "Login User",
      email: baseUser.email,
      password: baseUser.password,
      role: "customer",
    });
    const res = await agent.post("/api/auth/login").send({
      email: baseUser.email,
      password: baseUser.password,
    });
    expect(res.status).toBe(200);
    const cookie = res.headers["set-cookie"];
    expect(Array.isArray(cookie)).toBe(true);
    const tokenCookie = cookie.find((c) => c.startsWith("token="));
    expect(tokenCookie).toBeTruthy();
    expect(tokenCookie).toContain("HttpOnly");
  });

  test("wrong password is rejected", async () => {
    const res = await agent.post("/api/auth/login").send({
      email: baseUser.email,
      password: "WrongPassword!",
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("a deactivated user cannot log in", async () => {
    const email = `deact${Date.now()}@example.com`;
    await User.create({
      name: "Deactivated",
      email,
      password: "Password123!",
      role: "customer",
      isActive: false,
    });
    const res = await agent.post("/api/auth/login").send({
      email,
      password: "Password123!",
    });
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test("protected routes return 401 without a cookie", async () => {
    const unauth = request(app);
    const res = await unauth.get("/api/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test("the existing cookie of a deactivated user is rejected on the next request", async () => {
    const email = `blocked${Date.now()}@example.com`;
    await User.create({
      name: "Blocked",
      email,
      password: "Password123!",
      role: "customer",
    });
    const a = request.agent(app);
    await a.post("/api/auth/login").send({ email, password: "Password123!" });
    // Deactivate via direct DB write
    await User.findOneAndUpdate({ email }, { isActive: false });
    const res = await a.get("/api/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test("/me never returns the password hash", async () => {
    const email = `me${Date.now()}@example.com`;
    await User.create({
      name: "Me",
      email,
      password: "Password123!",
      role: "customer",
    });
    const a = request.agent(app);
    await a.post("/api/auth/login").send({ email, password: "Password123!" });
    const res = await a.get("/api/auth/me");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.password).toBeUndefined();
  });
});
