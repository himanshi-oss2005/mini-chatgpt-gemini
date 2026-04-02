import express from "express";
import { signup, login } from "../controllers/authController.js";
import {
  validateSignup,
  validateLogin,
} from "../middleware/validateAuth.js";
import { authLimiter } from "../middleware/rateLimiter.js";



const router = express.Router();

// 🔐 Auth Routes with validation
router.post("/signup", authLimiter, validateSignup, signup);
router.post("/login", authLimiter, validateLogin, login);

export default router;