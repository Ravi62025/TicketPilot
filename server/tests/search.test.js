const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// Mock AI services so no test touches the network.
jest.mock("../src/services/embeddingService", () => ({
  generateEmbedding: jest.fn(() => null),
  reindexArticle: jest.fn(() => ({ status: "unavailable", count: 0, failed: 0 })),
  deleteChunks: jest.fn(() => {}),
}));

let mongod;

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
});

afterAll(async () => {
  await mongoose.connection.close();
  if (mongod) await mongod.stop();
});

const request = require("supertest");
const app = require("../src/app");
const agent = request.agent(app);
const { searchUserLimiter } = require("../src/middleware/rateLimit");

// One shared app and database for the whole file; no module resets.

const makeRes = () => ({
  statusCode: undefined,
  body: undefined,
  status(code) { this.statusCode = code; return this; },
  json(body) { this.body = body; return this; },
});

const createUser = async (overrides = {}) => {
  const User = require("../src/models/User");
  const email = `user${crypto.randomUUID()}@example.com`;
  return User.create({
    name: "Test User",
    email,
    password: "Password123!",
    role: "customer",
    ...overrides,
  });
};

// Sign with the same payload shape the real login route uses; read JWT_SECRET inside.
const signToken = (user) =>
  jwt.sign(
    { id: String(user._id), email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

const authForIp = (user, ip) => ({
  Cookie: `token=${signToken(user)}`,
  "X-Forwarded-For": ip,
});

const ipUnauth = "10.0.0.1";
const ipValidation = "10.0.0.2";
const ipAuthenticated = "10.0.0.3";
const ipRateLimit = "10.0.0.4";

describe("Unauthenticated search", () => {
  test("search without a cookie returns 401", async () => {
    const res = await agent.get("/api/help-articles/search?q=test");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

describe("Query length validation", () => {
  let user;
  beforeAll(async () => {
    user = await createUser();
  });

  test("a query of 201 characters returns 400 (not truncated)", async () => {
    const longQuery = "x".repeat(201);
    const res = await agent
      .get("/api/help-articles/search")
      .query({ q: longQuery })
      .set(authForIp(user, ipValidation));
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

describe("Authenticated search", () => {
  let user;
  beforeAll(async () => {
    user = await createUser();
  });

  test("an authenticated search returns 200 with the embedding service mocked", async () => {
    const res = await agent
      .get("/api/help-articles/search?q=test")
      .set(authForIp(user, ipAuthenticated));
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe("Per-IP rate limit", () => {
  let user;
  beforeAll(async () => {
    user = await createUser();
  });

  test("30 authenticated requests are not 429 and the 31st returns 429", async () => {
    for (let i = 0; i < 30; i++) {
      const res = await agent
        .get("/api/help-articles/search?q=test")
        .set(authForIp(user, ipRateLimit));
      expect(res.status).not.toBe(429);
    }
    const res = await agent
      .get("/api/help-articles/search?q=test")
      .set(authForIp(user, ipRateLimit));
    expect(res.status).toBe(429);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("Too many search requests");
  });
});

describe("Per-user search limiter (unit)", () => {
  beforeAll(() => {
    searchUserLimiter.reset();
  });

  const makeReq = (userId) => ({ user: { id: userId } });

  test("first 60 calls call next, 61st responds 429", () => {
    const userId = "user-per-user-1";
    let nextCalled = 0;

    for (let i = 0; i < 60; i++) {
      const req = makeReq(userId);
      const res = makeRes();
      let nextRan = false;
      searchUserLimiter(req, res, () => {
        nextRan = true;
        nextCalled += 1;
      });
      expect(nextRan).toBe(true);
      expect(res.statusCode).toBeUndefined();
    }

    const req = makeReq(userId);
    const res = makeRes();
    searchUserLimiter(req, res, () => {
      nextCalled += 1;
    });
    expect(res.statusCode).toBe(429);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("Too many searches");
    expect(nextCalled).toBe(60);
  });

  test("after reset, the limiter passes again", () => {
    searchUserLimiter.reset();
    const userId = "user-per-user-2";
    const req = makeReq(userId);
    const res = makeRes();
    let nextRan = false;
    searchUserLimiter(req, res, () => {
      nextRan = true;
    });
    expect(nextRan).toBe(true);
    expect(res.statusCode).toBeUndefined();
  });
});
