const { generateReplyDraft, draftLimiter } = require("../services/aiReplyService");
const Ticket = require("../models/Ticket");
const User = require("../models/User");
const Message = require("../models/Message");
const { validationResult } = require("express-validator");

/**
 * POST /api/tickets/:id/ai-reply-draft
 * Agent/admin-only: generate an AI reply draft for a ticket conversation.
 * Body: {} (no body needed; question is derived from the ticket)
 */
exports.generateAIDraft = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  // Rate limit: 20 drafts per hour per user
  if (!draftLimiter(req.user.id)) {
    return res.status(429).json({
      success: false,
      message: "Too many drafts. Slow down.",
    });
  }

  try {
    const ticket = await Ticket.findById(req.params.id).populate("customer", "name email");
    if (!ticket) {
      return res.status(404).json({ success: false, message: "Ticket not found" });
    }

    // Authorization: agents and admins can access any ticket
    if (req.user.role !== "admin" && req.user.role !== "agent") {
      return res.status(403).json({
        success: false,
        message: "Forbidden: only agents and admins can generate reply drafts",
      });
    }

    // Determine the question: latest customer message, or ticket description
    let question = ticket.description;
    let conversation = [];

    const messages = await Message.find({ ticket: req.params.id })
      .populate("sender", "name email role")
      .sort({ createdAt: 1 });

    if (messages.length > 0) {
      // Use the latest customer message as the question
      const customerMessages = messages.filter(
        (m) => m.sender && m.sender.role === "customer"
      );
      if (customerMessages.length > 0) {
        question = customerMessages[customerMessages.length - 1].body;
      }

      // Build conversation context for the last 10 messages
      conversation = messages.map((m) => ({
        senderRole: m.sender ? m.sender.role : "unknown",
        senderName: m.sender ? m.sender.name : "unknown",
        body: m.body,
        createdAt: m.createdAt,
      }));
    }

    const customerName = ticket.customer && ticket.customer.name ? ticket.customer.name.split(" ")[0] : "there";
    const loggedInUser = await User.findById(req.user.id).select("name");
    const agentName = loggedInUser && loggedInUser.name ? loggedInUser.name : req.user.email;

    // Treat customer and agent names as untrusted data: strip line breaks, cap at 40 chars.
    const sanitizeName = (name) => String(name).replace(/\r?\n|\r/g, " ").slice(0, 40);

    const result = await generateReplyDraft({
      ticketId: ticket._id,
      question,
      conversation,
      userId: req.user.id,
      customerName: sanitizeName(customerName),
      agentName: sanitizeName(agentName),
    });

    if (!result.success) {
      const statusCode = result.retryable ? 502 : 400;
      return res.status(statusCode).json({
        success: false,
        message: result.message,
      });
    }

    return res.json({
      success: true,
      draft: result.draft,
      sources: result.sources,
      noRelevant: result.noRelevant || false,
    });
  } 
  catch (error) {
    console.error(
       "AI draft generation failed:",
        error && error.name,
        error && error.message && error.message.slice(0, 200)
   );
  }
};
