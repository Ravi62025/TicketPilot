require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./src/config/db");
const User = require("./src/models/User");
const Ticket = require("./src/models/Ticket");
const Message = require("./src/models/Message");
const HelpArticle = require("./src/models/HelpArticle");
const ArticleChunk = require("./src/models/ArticleChunk");
const { classifyTicket } = require("./src/services/aiService");
const { generateEmbedding } = require("./src/services/embeddingService");

const ADMIN_EMAIL = "admin@ticketpilot.local";
const AGENT_EMAIL = "agent@ticketpilot.local";
const JOHN_EMAIL = "john@example.com";
const JANE_EMAIL = "jane@example.com";
const DEMO_CUSTOMER_EMAILS = [JOHN_EMAIL, JANE_EMAIL];

const users = [
  { name: "Admin User", email: ADMIN_EMAIL, password: "Admin@123", role: "admin", isActive: true },
  { name: "Agent Smith", email: AGENT_EMAIL, password: "Agent@123", role: "agent", isActive: true },
  { name: "John Customer", email: JOHN_EMAIL, password: "Customer@123", role: "customer", isActive: true },
  { name: "Jane Customer", email: JANE_EMAIL, password: "Customer@123", role: "customer", isActive: true },
];

const tickets = [
  {
    subject: "Charged twice for order #1042",
    description: "I was charged twice for the same order (#1042) on my credit card. Can you refund the duplicate charge?",
    customer: JOHN_EMAIL,
    status: "resolved",
    priority: "high",
    category: "billing",
    sentiment: "negative",
    assignedAgent: AGENT_EMAIL,
  },
  {
    subject: "Refund for returned shoes not received",
    description: "I returned a pair of shoes two weeks ago but my refund still has not arrived. Please help.",
    customer: JANE_EMAIL,
    status: "open",
    priority: "high",
    category: "billing",
    sentiment: "negative",
    assignedAgent: null,
  },
  {
    subject: "App crashes when I upload a photo",
    description: "The mobile app crashes every time I try to upload a photo to my profile. Running on iOS 17.4.",
    customer: JOHN_EMAIL,
    status: "in_progress",
    priority: "urgent",
    category: "technical",
    sentiment: "negative",
    assignedAgent: AGENT_EMAIL,
  },
  {
    subject: "Can you add dark mode?",
    description: "It would be great if the website supported a dark mode theme for easier reading at night.",
    customer: JANE_EMAIL,
    status: "open",
    priority: "medium",
    category: "feature",
    sentiment: "positive",
    assignedAgent: null,
  },
  {
    subject: "How do I change my delivery address?",
    description: "I recently moved and need to update my delivery address before my next order ships.",
    customer: JOHN_EMAIL,
    status: "resolved",
    priority: "low",
    category: "general",
    sentiment: "neutral",
    assignedAgent: AGENT_EMAIL,
  },
  {
    subject: "Thanks, the issue is fixed!",
    description: "Just wanted to say thanks for fixing my login issue so quickly. Great support!",
    customer: JANE_EMAIL,
    status: "closed",
    priority: "low",
    category: "general",
    sentiment: "positive",
    assignedAgent: null,
  },
  {
    subject: "Cannot log into my account after password reset",
    description: "I reset my password yesterday but I still cannot log in. The link seems expired.",
    customer: JOHN_EMAIL,
    status: "open",
    priority: "high",
    category: "technical",
    sentiment: "negative",
    assignedAgent: AGENT_EMAIL,
  },
  {
    subject: "Where is my order #2058?",
    description: "Order #2058 was supposed to arrive last week but tracking has not updated in days.",
    customer: JANE_EMAIL,
    status: "in_progress",
    priority: "medium",
    category: "general",
    sentiment: "negative",
    assignedAgent: null,
  },
  {
    subject: "Payment card declined on checkout",
    description: "My card keeps getting declined at checkout even though there are sufficient funds.",
    customer: JOHN_EMAIL,
    status: "open",
    priority: "urgent",
    category: "billing",
    sentiment: "negative",
    assignedAgent: AGENT_EMAIL,
  },
  {
    subject: "How do I cancel my subscription?",
    description: "I would like to cancel my monthly subscription. Please let me know the steps.",
    customer: JANE_EMAIL,
    status: "resolved",
    priority: "medium",
    category: "general",
    sentiment: "neutral",
    assignedAgent: null,
  },
  {
    subject: "Mobile app won't send notifications",
    description: "Push notifications stopped coming through on my Android phone after the latest update.",
    customer: JOHN_EMAIL,
    status: "open",
    priority: "medium",
    category: "technical",
    sentiment: "negative",
    assignedAgent: null,
  },
  {
    subject: "Website looks great, keep it up!",
    description: "Just a quick note to say the new website design looks great. Keep up the good work.",
    customer: JANE_EMAIL,
    status: "closed",
    priority: "low",
    category: "general",
    sentiment: "positive",
    assignedAgent: AGENT_EMAIL,
  },
];

const conversations = {
  "Charged twice for order #1042": [
    { sender: JOHN_EMAIL, body: "I was charged twice for order #1042. Can you help?" },
    { sender: AGENT_EMAIL, body: "I'm sorry about that. I've located the duplicate charge and started a refund." },
    { sender: JOHN_EMAIL, body: "Thank you, how long will it take to appear?" },
    { sender: AGENT_EMAIL, body: "The refund should show up within 3-5 business days." },
    { sender: JOHN_EMAIL, body: "Perfect, thanks!" },
  ],
  "Refund for returned shoes not received": [
    { sender: JANE_EMAIL, body: "I returned shoes two weeks ago and still no refund." },
    { sender: AGENT_EMAIL, body: "I'll look into this right away. Can you share your return tracking number?" },
  ],
  "App crashes when I upload a photo": [
    { sender: JOHN_EMAIL, body: "App crashes on photo upload. iOS 17.4, latest app version." },
    { sender: AGENT_EMAIL, body: "Thanks for the details. Our team is investigating the crash on iOS 17." },
    { sender: JOHN_EMAIL, body: "Let me know if you need a crash log." },
  ],
  "Cannot log into my account after password reset": [
    { sender: JOHN_EMAIL, body: "Password reset link expired and I still can't log in." },
    { sender: AGENT_EMAIL, body: "I've sent a new reset link. Please check your inbox." },
    { sender: JOHN_EMAIL, body: "Got it, I'll try again now." },
    { sender: AGENT_EMAIL, body: "Let us know if it works this time." },
  ],
  "Payment card declined on checkout": [
    { sender: JOHN_EMAIL, body: "Card declined at checkout with sufficient funds." },
    { sender: AGENT_EMAIL, body: "This may be a gateway issue. Trying a different card or payment method may help in the meantime." },
    { sender: JOHN_EMAIL, body: "I'll try PayPal instead." },
  ],
  "Mobile app won't send notifications": [
    { sender: JOHN_EMAIL, body: "Push notifications stopped after the Android update." },
    { sender: AGENT_EMAIL, body: "Have you checked your app notification settings?" },
    { sender: JOHN_EMAIL, body: "Yes, everything is enabled. Still nothing." },
    { sender: AGENT_EMAIL, body: "We'll push a fix in the next release." },
    { sender: JOHN_EMAIL, body: "Thanks for looking into it." },
  ],
};

const articles = [
  {
    title: "Refund Policy",
    slug: "refund-policy",
    content: "You can return any unused item within 30 days of delivery for a full refund. Refunds are processed within 3-5 business days after we receive the returned item. To start a return, go to Your Orders and select the item you want to return.",
    category: "Billing",
  },
  {
    title: "Shipping Times",
    slug: "shipping-times",
    content: "Standard shipping takes 5-7 business days. Express shipping takes 2-3 business days. Overnight shipping is available for most addresses. Delivery estimates are shown at checkout before you place your order.",
    category: "Shipping",
  },
  {
    title: "Changing Your Delivery Address",
    slug: "changing-delivery-address",
    content: "You can update your delivery address in Account Settings under Addresses. Changes made before an order ships will apply to that order. Changes made after shipping apply only to future orders.",
    category: "Account",
  },
  {
    title: "Payment Problems",
    slug: "payment-problems",
    content: "If your card is declined, first check that your card details and billing address are correct. Make sure you have sufficient funds. You can also try PayPal or Apple Pay. Contact your bank if the issue persists.",
    category: "Billing",
  },
  {
    title: "Account and Password Help",
    slug: "account-and-password-help",
    content: "If you cannot log in, use the Forgot Password link on the login page. A reset link will be sent to your email. If you do not receive it, check your spam folder or contact support.",
    category: "Account",
  },
];

// Create dates spread over the past 30 days.
const daysAgo = (days) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - days);
  return d;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const seedDemo = async ({ reset = false } = {}) => {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to run seed:demo in production. Set NODE_ENV to development.");
    process.exit(1);
  }

  await connectDB();

  // 1. Ensure demo accounts exist.
  for (const u of users) {
    const exists = await User.findOne({ email: u.email });
    if (exists) {
      continue;
    }
    await User.create(u);
    console.log(`Created user: ${u.email} (${u.role})`);
  }

  const admin = await User.findOne({ email: ADMIN_EMAIL });
  const agent = await User.findOne({ email: AGENT_EMAIL });
  const john = await User.findOne({ email: JOHN_EMAIL });
  const jane = await User.findOne({ email: JANE_EMAIL });

  if (!admin || !agent || !john || !jane) {
    console.error("Missing demo users. Run `npm run seed` first.");
    process.exit(1);
  }

  // 2. Optional reset: delete only demo customers' tickets and messages.
  if (reset) {
    const demoTickets = await Ticket.find({
      customer: { $in: [john._id, jane._id] },
    }).select("_id");
    const demoTicketIds = demoTickets.map((t) => t._id);
    await Message.deleteMany({ ticket: { $in: demoTicketIds } });
    await Ticket.deleteMany({ customer: { $in: [john._id, jane._id] } });
    console.log("Reset: removed demo tickets and messages");
  }

  const emailToUser = {
    [JOHN_EMAIL]: john,
    [JANE_EMAIL]: jane,
    [AGENT_EMAIL]: agent,
    [ADMIN_EMAIL]: admin,
  };

  // 3. Create tickets (skip ones that already exist, matched by customer + subject).
  let createdTickets = 0;
  let skippedTickets = 0;
  const createdTicketIds = [];

  for (const t of tickets) {
    const customer = emailToUser[t.customer];
    const existing = await Ticket.findOne({ customer: customer._id, subject: t.subject });
    if (existing) {
      skippedTickets += 1;
      console.log(`Skipped existing ticket: "${t.subject}" for ${t.customer}`);
      continue;
    }

    const assignedAgent = t.assignedAgent ? agent._id : null;
    const days = Math.floor(Math.random() * 30);
    const createdAt = daysAgo(days);
    const updatedAt = new Date(createdAt.getTime() + Math.floor(Math.random() * 3) * 86400000);

    // resolvedAt: a realistic time after createdAt for resolved/closed tickets (2-30 hours).
    let resolvedAt = null;
    if (t.status === "resolved" || t.status === "closed") {
      const hours = 2 + Math.floor(Math.random() * 28);
      resolvedAt = new Date(createdAt.getTime() + hours * 60 * 60000);
      // Make sure resolvedAt is not after updatedAt if updatedAt is earlier.
      if (updatedAt > resolvedAt) {
        resolvedAt = new Date(updatedAt.getTime() - 60 * 60000);
        if (resolvedAt <= createdAt) resolvedAt = new Date(createdAt.getTime() + 60 * 60000);
      }
    }

    const result = await Ticket.collection.insertOne({
      subject: t.subject,
      description: t.description,
      customer: customer._id,
      assignedAgent,
      status: t.status,
      priority: t.priority,
      category: t.category,
      sentiment: t.sentiment,
      aiStatus: "pending",
      resolvedAt,
      createdAt,
      updatedAt,
    });

    const ticketId = result.insertedId;
    createdTicketIds.push(ticketId);
    createdTickets += 1;

    // Add conversation if one exists for this ticket.
    const conv = conversations[t.subject];
    if (conv) {
      let msgCreatedAt = new Date(createdAt.getTime() + 3600000); // start 1 hour after ticket
      for (const m of conv) {
        const sender = emailToUser[m.sender];
        await Message.collection.insertOne({
          ticket: ticketId,
          sender: sender._id,
          body: m.body,
          createdAt: msgCreatedAt,
        });
        msgCreatedAt = new Date(msgCreatedAt.getTime() + 30 * 60000); // next message 30 min later
      }
    }
  }

  // 4. Run AI classification on each ticket (~4s between calls to stay within free limits).
  let aiDone = 0;
  let aiFailed = 0;
  const failedSubjects = [];

  for (const ticketId of createdTicketIds) {
    const ticket = await Ticket.findById(ticketId);
    if (!ticket) continue;

    try {
      const classification = await classifyTicket(ticket.subject, ticket.description);
      if (classification) {
        await Ticket.collection.updateOne(
          { _id: ticketId },
          {
            $set: {
              category: classification.category,
              priority: classification.priority,
              sentiment: classification.sentiment,
              aiStatus: "done",
            },
          }
        );
        aiDone += 1;
      } else {
        await Ticket.collection.updateOne({ _id: ticketId }, {
          $set: {
            category: "general",
            priority: "medium",
            sentiment: "neutral",
            aiStatus: "failed",
          },
        });
        aiFailed += 1;
        failedSubjects.push(ticket.subject);
      }
    } catch {
      await Ticket.collection.updateOne({ _id: ticketId }, {
        $set: {
          category: "general",
          priority: "medium",
          sentiment: "neutral",
          aiStatus: "failed",
        },
      });
      aiFailed += 1;
      failedSubjects.push(ticket.subject);
    }

    await sleep(4000);
  }

  console.log(`Tickets: ${createdTickets} created, ${skippedTickets} skipped`);
  console.log(`AI classification: ${aiDone} done, ${aiFailed} failed`);
  if (failedSubjects.length > 0) {
    console.log("Tickets with failed AI classification:");
    for (const s of failedSubjects) {
      console.log(` - ${s}`);
    }
  }

  // 5. Create help articles with chunks and embeddings (skip existing titles).
  let articlesCreated = 0;
  let articlesSkipped = 0;
  const skippedTitles = [];

  for (const a of articles) {
    const existing = await HelpArticle.findOne({ title: new RegExp(`^${a.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") });
    if (existing) {
      articlesSkipped += 1;
      skippedTitles.push(a.title);
      continue;
    }

    const article = await HelpArticle.create({
      title: a.title,
      slug: a.slug,
      content: a.content,
      summary: a.content.slice(0, 160) + "...",
      category: a.category,
      tags: [a.category.toLowerCase(), "help"],
      isPublished: true,
      createdBy: admin._id,
    });

    const chunks = [
      { chunkIndex: 0, content: a.content.slice(0, 1200) },
      { chunkIndex: 1, content: a.content.slice(1200) },
    ].filter((c) => c.content.trim().length > 0);

    const chunkDocs = [];
    let embeddingFailed = false;
    for (const c of chunks) {
      const embedding = await generateEmbedding(c.content);
      if (!embedding || embedding.length === 0) {
        embeddingFailed = true;
        break;
      }
      chunkDocs.push({
        article: article._id,
        chunkIndex: c.chunkIndex,
        content: c.content,
        embedding,
        tokenCount: c.content.length,
      });
    }

    if (embeddingFailed) {
      // Delete the article we just created — no zero-vector embeddings allowed.
      await HelpArticle.findByIdAndDelete(article._id);
      console.log(`Skipped article (embedding failed): ${a.title}`);
      articlesSkipped += 1;
      skippedTitles.push(a.title);
      continue;
    }

    if (chunkDocs.length > 0) {
      await ArticleChunk.insertMany(chunkDocs);
      await HelpArticle.findByIdAndUpdate(article._id, {
        chunkCount: chunkDocs.length,
        lastIndexedAt: new Date(),
      });
    }

    articlesCreated += 1;
  }

  console.log(`Articles: ${articlesCreated} created, ${articlesSkipped} skipped`);
  if (skippedTitles.length > 0) {
    console.log("Articles skipped:");
    for (const t of skippedTitles) {
      console.log(` - ${t}`);
    }
  }
  console.log("seed:demo complete");
  process.exit(0);
};

const reset = process.argv.includes("--reset");
seedDemo({ reset }).catch((error) => {
  console.error("seed:demo failed:", error.message);
  process.exit(1);
});
