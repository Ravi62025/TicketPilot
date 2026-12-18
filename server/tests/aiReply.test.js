const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Mock AI services so no test touches the network.
jest.mock("../src/services/aiReplyService", () => ({
  generateReplyDraft: jest.fn(),
  draftLimiter: jest.fn(() => true),
}));
jest.mock("../src/services/aiService", () => ({
  classifyTicket: jest.fn(() => null),
}));
jest.mock("../src/services/embeddingService", () => ({
  generateEmbedding: jest.fn(() => null),
  reindexArticle: jest.fn(() => ({ status: "unavailable", count: 0, failed: 0 })),
  deleteChunks: jest.fn(() => {}),
}));

const app = require("../src/app");
const User = require("../src/models/User");
const Ticket = require("../src/models/Ticket");
const { generateReplyDraft } = require("../src/services/aiReplyService");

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

describe("AI reply", () => {
  const customerEmail = `aireplycust${Date.now()}@example.com`;
  let customerAgent;

  beforeAll(async () => {
    customerAgent = await createCustomerAndLogin(customerEmail);
  });

  test("customers get 403 on AI reply draft", async () => {
    const ticket = await Ticket.create({
      subject: "AI ticket",
      description: "desc",
      customer: new mongoose.Types.ObjectId(),
      status: "open",
    });

    generateReplyDraft.mockResolvedValue({
      success: true,
      draft: "Hello",
      sources: [],
      noRelevant: false,
    });

    const res = await customerAgent.post(`/api/tickets/${ticket._id}/ai-reply-draft`).send({});
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    // AI service must not be called for unauthorized users.
    expect(generateReplyDraft).not.toHaveBeenCalled();
  });
});
