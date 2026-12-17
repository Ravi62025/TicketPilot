const User = require("../models/User");
const Ticket = require("../models/Ticket");
const { validationResult } = require("express-validator");
const { disconnectUser } = require("../socket");

const escapeRegex = (text) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * GET /api/users?role=&status=&search=&page=
 * Admin-only: list users with search, role/status filters and pagination.
 * Never returns password hashes.
 */
exports.listUsers = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const {
      page = 1,
      limit = 10,
      role,
      status,
      search,
    } = req.query;

    const filter = {};

    if (role) filter.role = role;
    if (status === "active") filter.isActive = { $ne: false };
    else if (status === "deactivated") filter.isActive = false;

    if (search) {
      const safeSearch = String(search).slice(0, 100);
      const escaped = escapeRegex(safeSearch);
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
      ];
    }

    const pageNum = Math.max(parseInt(page, 10), 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10), 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(filter).select("-password").sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      User.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: users,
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
 * POST /api/users
 * Admin-only: create an agent. Role is always "agent"; ignores any role sent by client.
 */
exports.createUser = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: existing.isActive === false
          ? "This email is associated with a deactivated account"
          : "Email already registered",
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: "agent",
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: "Agent created",
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * PATCH /api/users/:id/status with { isActive: boolean }
 * Admin-only: deactivate or reactivate a user.
 * Rejects: your own account, any admin account, and an invalid id.
 * When deactivating an agent, sets assignedAgent to null on all their tickets.
 */
exports.toggleUserStatus = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user id",
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Cannot deactivate/reactivate yourself.
    if (String(user._id) === String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot change your own account status",
      });
    }

    // Cannot manage admin accounts.
    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin accounts cannot be deactivated",
      });
    }

    user.isActive = isActive === true;
    await user.save();

    // Disconnect all sockets for the deactivated user (any role).
    if (isActive === false) {
      disconnectUser(user._id.toString());
    }

    // When deactivating an agent, unassign all their tickets (agent-only).
    if (isActive === false && user.role === "agent") {
      await Ticket.updateMany(
        { assignedAgent: user._id },
        { $set: { assignedAgent: null } }
      );
    }

    return res.json({
      success: true,
      message: `User ${user.isActive ? "activated" : "deactivated"} successfully`,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, isActive: user.isActive },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
