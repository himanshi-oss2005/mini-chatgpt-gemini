import rateLimit from "express-rate-limit";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 10, // limit each IP
  message: {
    success: false,
    message: "Too many requests, try again later",
  },
});

export const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // limit per minute
  message: {
    success: false,
    message: "Too many AI requests, slow down",
  },
});