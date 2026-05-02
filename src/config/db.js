const mongoose = require("mongoose");

async function connectDB(mongoUri) {
  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log("Connected to MongoDB");
  } catch (error) {
    if (error.code === "ECONNREFUSED" && String(error.hostname || "").startsWith("_mongodb._tcp.")) {
      console.error("MongoDB SRV lookup failed.");
      console.error("Use a local URI like mongodb://127.0.0.1:27017/team-task-manager");
      console.error("or replace the Atlas SRV string with a standard mongodb:// connection string.");
    } else {
      console.error("MongoDB connection failed:", error.message);
    }
    throw error;
  }
}

module.exports = connectDB;
