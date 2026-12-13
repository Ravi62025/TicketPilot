const express = require("express");
const { query, validationResult } = require("express-validator");
const { auth, allowRoles } = require("../middleware/auth");
const rateLimit = require("express-rate-limit");
const { getAnalytics } = require("../controllers/analyticsController");
const { getDashboardSummary } = require("../controllers/dashboardController");

// Analytics rate limiter: 120 requests per 15 minutes per IP.
const analyticsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later" },
});

// Dashboard summary rate limiter: 120 requests per 15 minutes per IP.
const dashboardLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later" },
});

const router = express.Router();

router.use(auth);

/**
 * GET /api/analytics
 * Admin only. Aggregated ticket analytics for a range (7, 30 or 90 days).
 */
router.get(
  "/analytics",
  allowRoles("admin"),
  analyticsLimiter,
  [query("range").optional().trim().isIn(["7", "30", "90"])],
  getAnalytics
);

/**
 * GET /api/dashboard/summary
 * Any logged-in user. Role-appropriate dashboard summary.
 */
router.get("/dashboard/summary", dashboardLimiter, getDashboardSummary);

module.exports = router;
