import express from "express";
import {
  chatWithAI,
  shareChat,
  getChats,
  deleteChat,
  chatWithAIStream,
  getSharedChat,
  renameChat,
  getSingleChat,
  togglePin,
} from "../controllers/chatController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import {
  validateChatInput,
  validateChatId,
} from "../middleware/validateChat.js";
import { aiLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// ===============================
// 🌍 PUBLIC ROUTES
// ===============================
router.get("/share/:shareId", getSharedChat);

// ===============================
// 🔐 PROTECTED ROUTES
// ===============================
router.use(authMiddleware);

// ===============================
// 💬 AI CHAT
// ===============================
router.post("/", aiLimiter, validateChatInput, chatWithAI);
router.post("/stream", aiLimiter, validateChatInput, chatWithAIStream);

// ===============================
// 📂 CHAT MANAGEMENT
// ===============================

// 📥 Get all chats (sidebar)
router.get("/", getChats);

// ✏️ Rename chat
router.put("/:id/rename", validateChatId, renameChat);

// 🔗 Share / regenerate link
router.post("/:id/share", validateChatId, shareChat);

// 📌 Pin / unpin
router.patch("/:id/pin", validateChatId, togglePin);

// 🗑️ Delete chat
router.delete("/:id", validateChatId, deleteChat);

// 📄 Get single chat (⚠️ ALWAYS LAST)
router.get("/:id", validateChatId, getSingleChat);

export default router;

