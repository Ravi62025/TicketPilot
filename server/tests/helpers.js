const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../src/app");
const User = require("../src/models/User");

// Start an in-memory MongoDB and connect. Must be called in each test file
// before tests run (e.g. in beforeAll).
let mongod;

exports.startDb = async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  process.env.MONGO_URI = uri;
  process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-key-at-least-32-chars!!";
  process.env.NODE_ENV = "test";
  process.env.CLIENT_URL = "http://localhost:5173";
  process.env.GEMINI_API_KEY = "test-key";
  process.env.AI_MODEL = "test-model";
  process.env.GENERATION_MODEL = "test-model";
  process.env.EMBEDDING_MODEL = "test-model";
  await mongoose.connect(uri);
};

exports.stopDb = async () => {
  await mongoose.connection.close();
  if (mongod) {
    await mongod.stop();
  }
};

// Helper: register + login a user and return the request agent with a cookie jar.
exports.createUserAndLogin = async (agent, overrides = {}) => {
  const user = {
    name: "Test User",
    email: `user${Date.now()}@example.com`,
    password: "Password123!",
    role: "customer",
    ...overrides,
  };

  // Register
  await agent.post("/api/auth/register").send(user);

  // Login
  const res = await agent.post("/api/auth/login").send({
    email: user.email,
    password: user.password,
  });
  expect(res.status).toBe(200);

  return { user, agent };
};

// Helper: create an admin, log in, return agent.
exports.createAdminAndLogin = async (agent) => {
  const user = {
    name: "Admin User",
    email: `admin${Date.now()}@example.com`,
    password: "Password123!",
    role: "admin",
  };

  // Bypass public registration (always customer) by inserting directly.
  await User.create({ ...user, role: "admin" });

  const res = await agent.post("/api/auth/login").send({
    email: user.email,
    password: user.password,
  });
  expect(res.status).toBe(200);

  return { user, agent };
};

// Helper: log in an existing user.
exports.loginAs = async (agent, email, password) => {
  const res = await agent.post("/api/auth/login").send({ email, password });
  expect(res.status).toBe(200);
  return agent;
};
