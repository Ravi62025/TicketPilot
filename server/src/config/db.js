const dns = require("dns");
const mongoose = require("mongoose");

// Use Google's public DNS resolver so Atlas SRV records resolve reliably
// (the default resolver can fail with EBADRESP in some environments).
dns.setServers(["8.8.8.8"]);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
