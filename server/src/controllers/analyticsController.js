const Ticket = require("../models/Ticket");
const { validationResult } = require("express-validator");

/**
 * GET /api/analytics
 * Admin only: aggregated ticket analytics for a given range (7, 30 or 90 days).
 * Falls back to updatedAt for tickets without resolvedAt.
 */
exports.getAnalytics = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const range = String(req.query.range || "30");
  const days = parseInt(range, 10);

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - days + 1);

  try {
    const [
      totalsResult,
      resolutionResult,
      categoryResult,
      priorityResult,
      sentimentResult,
      dailyResult,
    ] = await Promise.all([
      // Totals by status
      Ticket.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),

      // Average resolution time in hours for resolved/closed tickets created in range
      Ticket.aggregate([
        {
          $match: {
            status: { $in: ["resolved", "closed"] },
            createdAt: { $gte: startDate, $lte: now },
          },
        },
        {
          $project: {
            resolutionHours: {
              $divide: [
                {
                  $subtract: [
                    { $ifNull: ["$resolvedAt", "$updatedAt"] },
                    "$createdAt",
                  ],
                },
                1000 * 60 * 60,
              ],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgResolutionHours: { $avg: "$resolutionHours" },
            count: { $sum: 1 },
          },
        },
      ]),

      // Counts by category
      Ticket.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),

      // Counts by priority
      Ticket.aggregate([
        { $group: { _id: "$priority", count: { $sum: 1 } } },
      ]),

      // Counts by sentiment
      Ticket.aggregate([
        { $group: { _id: "$sentiment", count: { $sum: 1 } } },
      ]),

      // Tickets created per day in range (zero-filled)
      Ticket.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: now },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
              },
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const statusCounts = { all: 0, open: 0, in_progress: 0, resolved: 0, closed: 0 };
    totalsResult.forEach((r) => {
      statusCounts[r._id] = r.count;
      statusCounts.all += r.count;
    });

    const avgResolutionHours =
      resolutionResult.length > 0 && resolutionResult[0].count > 0
        ? Math.round(resolutionResult[0].avgResolutionHours * 10) / 10
        : 0;

    const categoryCounts = {};
    categoryResult.forEach((r) => {
      categoryCounts[r._id] = r.count;
    });

    const priorityCounts = {};
    priorityResult.forEach((r) => {
      priorityCounts[r._id] = r.count;
    });

    const sentimentCounts = {};
    sentimentResult.forEach((r) => {
      sentimentCounts[r._id] = r.count;
    });

    // Zero-filled daily counts
    const dailyMap = {};
    dailyResult.forEach((r) => {
      dailyMap[r._id] = r.count;
    });
    const daily = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() - (days - 1 - i));
      const key = d.toISOString().slice(0, 10);
      daily.push({ date: key, count: dailyMap[key] || 0 });
    }

    return res.json({
      // Response shape:
      // {
      //   success: true,
      //   data: {
      //     range: number,                 // 7 | 30 | 90
      //     totals: { all, open, in_progress, resolved, closed },
      //     averageResolutionHours: number,
      //     byCategory: { [category]: number },
      //     byPriority: { [priority]: number },
      //     bySentiment: { [sentiment]: number },
      //     daily: [{ date: string, count: number }]  // zero-filled
      //   }
      // }
      success: true,
      data: {
        range: days,
        totals: statusCounts,
        averageResolutionHours: avgResolutionHours,
        byCategory: categoryCounts,
        byPriority: priorityCounts,
        bySentiment: sentimentCounts,
        daily,
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
