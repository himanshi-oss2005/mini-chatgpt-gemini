import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import morgan from "morgan";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import compression from "compression";

import connectDB from "./config/db.js";
import chatRoutes from "./routes/chatRoutes.js";
import fileRoutes from "./routes/fileRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import authMiddleware from "./middleware/authMiddleware.js";



dotenv.config();

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;

// 🔐 Security
app.use(helmet());
app.use(compression());

// 🌍 CORS
const allowedOrigins = [
  process.env.FRONTEND_URL,
  "http://localhost:5173"
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("CORS not allowed"));
    }
  },
  credentials: true
}));

// 📦 Body
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// 📊 Logger
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// 📁 Static
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// 🚦 Rate Limit
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
}));

app.use("/api/chat", rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50
}));

// 🐛 Debug
if (process.env.NODE_ENV === "development") {
  app.use("/api/chat", (req, res, next) => {
    console.log("📩 Chat Request:", {
      ip: req.ip,
      messageLength: req.body?.message?.length
    });
    next();
  });
}

// 🚀 Routes
app.use("/api/auth", authRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/file", authMiddleware, fileRoutes);

// ❤️ Health
app.get("/", (req, res) => {
  res.send("🚀 API is running...");
});

// ❌ 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route Not Found: ${req.originalUrl}`
  });
});

// 🔥 Error Handler
app.use((err, req, res, next) => {
  console.error("🔥 ERROR:", err.stack);

  res.status(err.status || 500).json({
    success: false,
    message: process.env.NODE_ENV === "production"
      ? "Something went wrong"
      : err.message,
  });
});

// 🛑 Shutdown
process.on("SIGTERM", () => {
  console.log("🛑 Server shutting down...");
  process.exit(0);
});

// 🚀 Start
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`✅ Server running on http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error("❌ DB Connection Failed:", error.message);
    process.exit(1);
  }
};

startServer();