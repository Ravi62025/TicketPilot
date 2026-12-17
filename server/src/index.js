require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { initSocket } = require("./socket");

const app = express();

// Middleware
app.use(express.json());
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
  const dbState = mongoose.connection.readyState;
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

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    const httpServer = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
    initSocket(httpServer);
  })
  .catch((error) => {
    console.error(`MongoDB connection failed: ${error.message}`);
    process.exit(1);
  });

module.exports = app;
