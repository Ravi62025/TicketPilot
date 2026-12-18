const Ticket = require("../models/Ticket");
const User = require("../models/User");
const { classifyTicket } = require("../services/aiService");
const { validationResult } = require("express-validator");

const escapeRegex = (text) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Return a trimmed description snippet for list results, never the whole
// description. When a search term matches the description, return about 80
// characters around the match; otherwise return the first 80 characters.
const buildDescriptionSnippet = (description, search) => {
  if (!description) return null;
  const text = String(description);
  if (search) {
    const safeSearch = String(search).slice(0, 100);
    const escaped = escapeRegex(safeSearch);
    const re = new RegExp(escaped, "i");
    const match = text.match(re);
    if (match) {
      const { index } = match;
      const start = Math.max(0, index - 40);
      const end = Math.min(text.length, index + match[0].length + 40);
      let snippet = text.slice(start, end);
      if (start > 0) snippet = "…" + snippet;
      if (end < text.length) snippet = snippet + "…";
      return snippet;
    }
    return null;
  }
  return text.slice(0, 80).trimEnd() || null;
};

const ALLOWED_SORTS = [
  "createdAt_desc",
  "createdAt_asc",
  "updatedAt_desc",
  "updatedAt_asc",
];

const parseSort = (sortValue) => {
  if (!ALLOWED_SORTS.includes(sortValue)) {
    return { updatedAt: -1 };
  }
  const [field, dir] = sortValue.split("_");
  return { [field]: dir === "desc" ? -1 : 1 };
};

// Simple fixed-window rate limiter: 10 ticket creations per hour per user.
const createTicketLimiterBuckets = new Map(); // userId => { count, resetAt }
const createTicketLimiter = (userId) => {
  const now = Date.now();
  let bucket = createTicketLimiterBuckets.get(userId);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + 60 * 60 * 1000 };
    createTicketLimiterBuckets.set(userId, bucket);
  }
  bucket.count += 1;
  return bucket.count <= 10;
};

/**
 * Background AI classification with an 8-second timeout.
 * Updates the ticket's category, priority, sentiment and aiStatus.
 */
const classifyInBackground = async (ticketId, subject, description) => {
  let classification;
  try {
    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("classification timeout")), 8000)
    );
    classification = await Promise.race([classifyTicket(subject, description), timeout]);
  } catch {
    classification = null;
  }

  const update = classification
    ? {
        category: classification.category,
        priority: classification.priority,
        sentiment: classification.sentiment,
        aiStatus: "done",
      }
    : { aiStatus: "failed" };

  try {
    await Ticket.findOneAndUpdate({ _id: ticketId, aiStatus: "pending" }, update);
  } catch {
    // Best effort; ignore DB errors in background job.
  }
};

/**
 * GET /api/tickets/agents
 * Staff-only: list agents for assignment dropdown.
 */
exports.listAgents = async (req, res) => {
  try {
    const agents = await User.find({ role: "agent", isActive: { $ne: false } }).select("name email").sort({ name: 1 });
    return res.json({ success: true, data: agents });
  } catch (_error) {
    console.error(_error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * GET /api/tickets
 * Customers see only their own. Agents and admins see all.
 */
exports.listTickets = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const {
      page = 1,
      limit = 10,
      search,
      status,
      priority,
      category,
      assignedAgent,
      sort,
    } = req.query;

    const filter = {};

    if (req.user.role === "customer") {
      filter.customer = req.user.id;
    }

    // Staff-only: support "me" and "unassigned" shortcuts for assignedAgent.
    let assignedAgentFilter = assignedAgent;
    if (assignedAgent === "me") {
      assignedAgentFilter = req.user.id;
    } else if (assignedAgent === "unassigned") {
      assignedAgentFilter = null;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (assignedAgentFilter !== undefined) {
      if (assignedAgentFilter === null) {
        filter.assignedAgent = null;
      } else {
        filter.assignedAgent = assignedAgentFilter;
      }
    }

    if (search) {
      const safeSearch = String(search).slice(0, 100);
      const escaped = escapeRegex(safeSearch);
      filter.$or = [
        { subject: { $regex: escaped, $options: "i" } },
        { description: { $regex: escaped, $options: "i" } },
      ];
    }

    const pageNum = Math.max(parseInt(page, 10), 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10), 1), 100);
    const skip = (pageNum - 1) * limitNum;
    const sortObj = parseSort(sort);

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .populate("customer", "name email role")
        .populate("assignedAgent", "name email role")
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum),
      Ticket.countDocuments(filter),
    ]);

    // List results never return the whole description; include a trimmed
    // snippet (search-aware when a search term is active) instead.
    const ticketList = tickets.map((ticket) => ({
      ...ticket.toObject(),
      description: buildDescriptionSnippet(ticket.description, search),
    }));

    return res.json({
      success: true,
      data: ticketList,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (_error) {
    console.error(_error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * GET /api/tickets/:id
 * Customers only their own. Agents and admins any ticket.
 */
exports.getTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate("customer", "name email role")
      .populate("assignedAgent", "name email role");

    if (!ticket) {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }

    if (req.user.role === "customer" && String(ticket.customer._id) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    return res.json({ success: true, data: ticket });
  } catch (error) {
    console.error(error);
    if (error.kind === "ObjectId") {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * POST /api/tickets
 * Only customers can create. Priority ignored (server default).
 */
exports.createTicket = async (req, res) => {
  if (req.user.role !== "customer") {
    return res.status(403).json({
      success: false,
      message: "Only customers can create tickets",
    });
  }

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  // Rate limit: 10 ticket creations per hour per user.
  if (!createTicketLimiter(req.user.id)) {
    return res.status(429).json({
      success: false,
      message: "Too many tickets. Slow down.",
    });
  }

  try {
    const { subject, description } = req.body;

    // Save immediately with defaults and aiStatus "pending"; classify in the
    // background so the customer is not kept waiting.
    const ticket = await Ticket.create({
      subject,
      description,
      customer: req.user.id,
      priority: "medium",
      category: "general",
      status: "open",
      sentiment: "neutral",
      aiStatus: "pending",
    });

    const populated = await Ticket.findById(ticket._id)
      .populate("customer", "name email role")
      .populate("assignedAgent", "name email role");

    // Fire-and-forget background AI classification (8-second timeout).
    classifyInBackground(ticket._id, subject, description);

    return res.status(201).json({
      success: true,
      message: "Ticket created",
      data: populated,
    });
  } catch (_error) {
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * PATCH /api/tickets/:id
 * Customers: only subject/description on their own open tickets.
 * Agents/admins: any ticket, all fields.
 */
exports.updateTicket = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }

    if (req.user.role === "customer") {
      if (String(ticket.customer) !== String(req.user.id)) {
        return res.status(403).json({ success: false, message: "Forbidden" });
      }
      if (ticket.status !== "open") {
        return res.status(403).json({ success: false, message: "Cannot update a closed ticket" });
      }
      const allowedUpdates = ["subject", "description"];
      const updates = Object.keys(req.body);
      if (!updates.every((key) => allowedUpdates.includes(key))) {
        return res.status(403).json({
          success: false,
          message: "Customers can only update subject and description",
        });
      }
      if (req.body.subject !== undefined) ticket.subject = req.body.subject;
      if (req.body.description !== undefined) ticket.description = req.body.description;
    } else {
      // Capture previous status before any assignment so we can detect transitions.
      const previousStatus = ticket.status;

      // Validate assignedAgent separately (no await inside a loop)
      if (req.body.assignedAgent !== undefined) {
        if (req.body.assignedAgent === null) {
          ticket.assignedAgent = null;
        } else {
          const agent = await User.findById(req.body.assignedAgent);
          if (!agent || agent.role !== "agent") {
            return res.status(400).json({
              success: false,
              message: "Assigned agent must be a valid agent",
            });
          }
          ticket.assignedAgent = req.body.assignedAgent;
        }
      }

      const scalarFields = [
        ...(req.user.role === "admin" ? ["subject", "description"] : []),
        "status",
        "priority",
        "category",
        "sentiment",
      ];

      const labelFieldsChanged = ["category", "priority", "sentiment"].some(
        (field) => req.body[field] !== undefined && req.body[field] !== ticket[field]
      );

      scalarFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          ticket[field] = req.body[field];
        }
      });

      if (labelFieldsChanged) {
        ticket.aiStatus = "corrected";
      }

      // Set/clear resolvedAt based on status transitions. Only staff can change status.
      const now = new Date();
      if (
        previousStatus !== ticket.status &&
        (ticket.status === "resolved" || ticket.status === "closed")
      ) {
        if (!ticket.resolvedAt) {
          ticket.resolvedAt = now;
        }
      } else if (
        previousStatus !== ticket.status &&
        (ticket.status === "open" || ticket.status === "in_progress")
      ) {
        ticket.resolvedAt = null;
      }
    }

    await ticket.save();

    const populated = await Ticket.findById(ticket._id)
      .populate("customer", "name email role")
      .populate("assignedAgent", "name email role");

    return res.json({
      success: true,
      message: "Ticket updated",
      data: populated,
    });
  } catch (error) {
    console.error(error);
    if (error.kind === "ObjectId") {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
