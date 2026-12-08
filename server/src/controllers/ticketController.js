const Ticket = require("../models/Ticket");
const User = require("../models/User");
const { validationResult } = require("express-validator");

const escapeRegex = (text) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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

/**
 * GET /api/tickets/agents
 * Staff-only: list agents for assignment dropdown.
 */
exports.listAgents = async (req, res) => {
  try {
    const agents = await User.find({ role: "agent" }).select("name email").sort({ name: 1 });
    return res.json({ success: true, data: agents });
  } catch (error) {
    console.error(error);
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

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (assignedAgent) filter.assignedAgent = assignedAgent;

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

    return res.json({
      success: true,
      data: tickets,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error(error);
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

    if (req.user.role === "customer" && ticket.customer._id.toString() !== req.user.id) {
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

  try {
    const { subject, description, category } = req.body;

    const ticket = await Ticket.create({
      subject,
      description,
      customer: req.user.id,
      priority: "medium",
      category: category || "general",
      status: "open",
      sentiment: "neutral",
    });

    const populated = await Ticket.findById(ticket._id)
      .populate("customer", "name email role")
      .populate("assignedAgent", "name email role");

    return res.status(201).json({
      success: true,
      message: "Ticket created",
      data: populated,
    });
  } catch (error) {
    console.error(error);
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
      if (ticket.customer.toString() !== req.user.id) {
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
      
      scalarFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          ticket[field] = req.body[field];
        }
      });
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
