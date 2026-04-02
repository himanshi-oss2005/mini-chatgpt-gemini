import mongoose from "mongoose";

const connectDB = async (retries = 5) => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is not defined in .env");
    }

    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      autoIndex: process.env.NODE_ENV === "development",
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    // 🔁 Connection Events
    mongoose.connection.on("disconnected", () => {
      console.warn("⚠️ MongoDB Disconnected");
    });

    mongoose.connection.on("reconnected", () => {
      console.log("🔄 MongoDB Reconnected");
    });

    mongoose.connection.on("error", (err) => {
      console.error("🔥 MongoDB Error:", err.message);
    });

  } catch (error) {
    console.error("❌ DB Connection Failed:", error.message);

    if (retries > 0) {
      console.log(`🔁 Retrying connection... (${retries} left)`);
      setTimeout(() => connectDB(retries - 1), 5000);
    } else {
      console.error("💀 Could not connect to MongoDB. Exiting...");
      process.exit(1);
    }
  }
};

export default connectDB;