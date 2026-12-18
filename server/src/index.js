require("dotenv").config();
const connectDB = require("./config/db");
const app = require("./app");
const { initSocket } = require("./socket");

// Refuse to start in production if JWT_SECRET is missing or shorter than 32 chars.
if (
  process.env.NODE_ENV === "production" &&
  (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
) {
  console.error("Fatal: JWT_SECRET must be set and at least 32 characters in production");
  process.exit(1);
}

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
