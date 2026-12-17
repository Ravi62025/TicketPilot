const Message = require("../models/Message");
const Ticket = require("../models/Ticket");
const { validationResult } = require("express-validator");

/**
 * GET /api/tickets/:id/messages
 * Returns the conversation history for a ticket.
 * Customers only their own tickets; agents/admins any ticket.
 */
exports.listMessages = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }

    const hasAccess =
      req.user.role === "admin" ||
      req.user.role === "agent" ||
      String(ticket.customer) === String(req.user.id);

    if (!hasAccess) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const messages = await Message.find({ ticket: req.params.id })
      .populate("sender", "name email role")
      .sort({ createdAt: 1 });

    return res.json({ success: true, data: messages });
  } catch (error) {
    console.error(error);
    if (error.kind === "ObjectId") {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
