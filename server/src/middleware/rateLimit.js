const rateLimit = require("express-rate-limit");

/**
 * General API rate limiter: 100 requests per 15 minutes per IP.
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later" },
});

/**
 * Strict limiter for auth endpoints: 10 requests per 15 minutes per IP.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many auth attempts, please try again later" },
});

/**
 * Limiter for the public semantic search endpoint: 30 requests per 15 minutes per IP.
 * This endpoint calls the Gemini embedding API, so it is rate limited to protect quota.
 */
const searchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many search requests, please try again later" },
});

// Per-user search limiter buckets: userId => { count, resetAt }.
const buckets = new Map();

// Sweep expired buckets periodically so the map does not grow unbounded.
const sweepInterval = setInterval(() => {
  const now = Date.now();
  for (const [userId, bucket] of buckets.entries()) {
    if (now > bucket.resetAt) buckets.delete(userId);
  }
}, 5 * 60 * 1000);
sweepInterval.unref();

/**
 * Per-user limiter for the public semantic search endpoint: 60 searches per hour per user.
 * Applied after authentication; only counts requests from signed-in users.
 */
const searchUserLimiter = (req, res, next) => {
  const userId = req.user?.id;
  if (!userId) return next();
  const now = Date.now();
  let bucket = buckets.get(userId);
  if (!bucket || now > bucket.resetAt) {
    // Expired or missing bucket: remove stale entry and start fresh.
    if (bucket) buckets.delete(userId);
    bucket = { count: 0, resetAt: now + 60 * 60 * 1000 };
    buckets.set(userId, bucket);
  }
  bucket.count += 1;
  if (bucket.count > 60) {
    return res.status(429).json({
      success: false,
      message: "Too many searches, try again later",
    });
  }
  next();
};
searchUserLimiter.reset = () => buckets.clear();

module.exports = { apiLimiter, authLimiter, searchLimiter, searchUserLimiter };
