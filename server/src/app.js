const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");

// Body parser with a size limit so oversized payloads are rejected early.
const expressJson = express.json({ limit: "100kb" });

const app = express();

// Trust proxy (e.g. behind a load balancer) so IP rate limits see real client addresses.
const trustProxyRaw = process.env.TRUST_PROXY;
if (trustProxyRaw !== undefined && trustProxyRaw !== "") {
  const trustProxyNum = Number(trustProxyRaw);
  if (!Number.isNaN(trustProxyNum)) {
    app.set("trust proxy", trustProxyNum);
  }
}

// Middleware
app.use(expressJson);
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(helmet());

// Health check API
app.get("/health", (req, res) => {
  const dbState = (require("mongoose").connection.readyState || 0);
  const states = { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" };
  res.status(200).json({
    success: true,
    message: "Server is healthy",
    database: states[dbState] || "unknown",
  });
});

// Root route
app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "TicketPilot API" });
});

// Routes will be mounted here
app.use("/api/auth", require("./routes/auth"));
app.use("/api/tickets", require("./routes/tickets"));
app.use("/api/tickets", require("./routes/messages"));
app.use("/api/tickets", require("./routes/aiReply"));
app.use("/api/help-articles", require("./routes/helpArticles"));
app.use("/api", require("./routes/analytics"));
app.use("/api/users", require("./routes/users"));

// 404 handler for unmatched routes
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
});

// Central error handler. Never returns stack traces in production.
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  const message = err.message || "Server error";
  const response = { success: false, message };
  if (process.env.NODE_ENV !== "production") {
    response.stack = err.stack;
  }
  return res.status(status).json(response);
});

module.exports = app;
