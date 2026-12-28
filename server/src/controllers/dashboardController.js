const mongoose = require("mongoose");
const Ticket = require("../models/Ticket");

/**
 * GET /api/dashboard/summary
 * Any logged-in user.
 * - Agents/admins: unassigned open tickets, tickets assigned to the current user
 *   by status, and urgent open tickets.
 * - Customers: their own counts by status and their 5 most recent tickets.
 */
exports.getDashboardSummary = async (req, res) => {
  try {
    if (req.user.role === "admin" || req.user.role === "agent") {
      const [unassignedOpen, myTickets, urgentOpen] = await Promise.all([
        Ticket.countDocuments({
          status: "open",
          assignedAgent: null,
        }),
        Ticket.aggregate([
          { $match: { assignedAgent: new mongoose.Types.ObjectId(req.user.id) } },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        Ticket.countDocuments({ status: "open", priority: "urgent" }),
      ]);

      const myTicketsByStatus = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
      myTickets.forEach((r) => {
        myTicketsByStatus[r._id] = r.count;
      });

      return res.json({
        // Staff response shape:
        // {
        //   success: true,
        //   data: {
        //     role: "admin" | "agent",
        //     unassignedOpen: number,
        //     myTickets: { open, in_progress, resolved, closed },
        //     urgentOpen: number
        //   }
        // }
        success: true,
        data: {
          role: req.user.role,
          unassignedOpen,
          myTickets: myTicketsByStatus,
          urgentOpen,
        },
      });
    }

    // Customer: own counts by status and 5 most recent tickets.
    const [countsResult, recentTickets] = await Promise.all([
      Ticket.aggregate([
        { $match: { customer: new mongoose.Types.ObjectId(req.user.id) } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Ticket.find({ customer: req.user.id })
        .sort({ updatedAt: -1 })
        .limit(5)
        .select("subject status priority createdAt updatedAt"),
    ]);

    const countsByStatus = { open: 0, in_progress: 0, resolved: 0, closed: 0 };
    countsResult.forEach((r) => {
      countsByStatus[r._id] = r.count;
    });

    return res.json({
      // Customer response shape:
      // {
      //   success: true,
      //   data: {
      //     role: "customer",
      //     counts: { open, in_progress, resolved, closed },
      //     recentTickets: [{ _id, subject, status, priority, createdAt, updatedAt }]  // max 5
      //   }
      // }
      success: true,
      data: {
        role: "customer",
        counts: countsByStatus,
        recentTickets,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
