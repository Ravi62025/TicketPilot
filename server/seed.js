require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./src/config/db");
const User = require("./src/models/User");

const users = [
  {
    name: "Admin User",
    email: "admin@ticketpilot.local",
    password: "Admin@123",
    role: "admin",
  },
  {
    name: "Agent Smith",
    email: "agent@ticketpilot.local",
    password: "Agent@123",
    role: "agent",
  },
  {
    name: "John Customer",
    email: "john@example.com",
    password: "Customer@123",
    role: "customer",
  },
  {
    name: "Jane Customer",
    email: "jane@example.com",
    password: "Customer@123",
    role: "customer",
  },
];

const seed = async () => {
  try {
    await connectDB();

    for (const u of users) {
      const exists = await User.findOne({ email: u.email });
      if (exists) {
        console.log(`Already exists: ${u.email}`);
        continue;
      }
      await User.create(u);
      console.log(`Created: ${u.email} (${u.role})`);
    }

    console.log("Seed complete");
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exit(1);
  }
};

seed();
