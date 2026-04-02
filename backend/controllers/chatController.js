import Chat from "../models/chatModel.js";
import PDF from "../models/pdfModel.js";
import {
  startChatSession,
  getModel,
  retryRequest,
} from "../utils/geminiClient.js";
import { buildPrompt } from "../utils/buildPrompt.js";
import { v4 as uuidv4 } from "uuid";

const MAX_MESSAGES = 40;

// ===============================
// 🔹 CHAT WITH AI (NON-STREAM)
// ===============================
export const chatWithAI = async (req, res, next) => {
  try {
    let { message, chatId, messages = [], systemPrompt } = req.body;


    if (!message?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    message = message
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    let chat;

    if (chatId) {
      chat = await Chat.findOne({
        _id: chatId,
        userId: req.user._id,
      });

      if (!chat) {
        return res.status(404).json({
          success: false,
          message: "Chat not found",
        });
      }
    }

    let context = "";
    const isPDFMode = systemPrompt?.toLowerCase()?.includes("pdf");

    if (isPDFMode) {
      const pdf = await PDF.findOne({ userId: req.user._id }).sort({
        createdAt: -1,
      });
      context = pdf ? pdf.content.slice(0, 5000) : "";
    }

    const cleanMessages = (messages || [])
      .filter((msg) => typeof msg.text === "string" && msg.text.trim())
      .slice(-10)
      .map((msg) => ({
        role: msg.role === "model" ? "model" : "user",
        parts: [{ text: msg.text.trim() }],
      }));

    const finalPrompt = buildPrompt({
      message,
      systemPrompt,
      context,
    });

    const safePrompt = finalPrompt.slice(0, 8000);
    const model = getModel();

    const result = await Promise.race([
      cleanMessages.length === 0
        ? retryRequest(() => model.generateContent(safePrompt))
        : retryRequest(() =>
          startChatSession(cleanMessages).sendMessage(safePrompt)
        ),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("AI Timeout")), 20000)
      ),
    ]);

    const reply = result?.response?.text?.()?.trim();

    if (!reply) {
      return res.status(500).json({
        success: false,
        message: "AI failed to generate response",
      });
    }

    const userMsg = {
      role: "user",
      text: message.trim(),
      createdAt: new Date(),
    };

    const aiMsg = {
      role: "model",
      text: reply,
      createdAt: new Date(),
    };

    if (chat) {
      chat.messages.push(userMsg, aiMsg);
      chat.lastMessage = message;
      chat.updatedAt = new Date();

      if (chat.messages.length > MAX_MESSAGES) {
        chat.messages = chat.messages.slice(-MAX_MESSAGES);
      }

      await chat.save();
    } else {
      chat = await Chat.create({
        userId: req.user._id,
        title: message.slice(0, 30),
        messages: [userMsg, aiMsg],
        lastMessage: message,
      });
    }

    res.json({
      success: true,
      reply,
      chatId: chat._id,
    });


  } catch (error) {
    next(error);
  }
};

// ===============================
// 🔥 STREAMING CHAT
// ===============================
export const chatWithAIStream = async (req, res) => {
  let timeout;

  try {
    if (!req.user) {
      res.write(`data: ${JSON.stringify({ type: "error", message: "Unauthorized" })}\n\n`);
      return res.end();
    }


    let { message, systemPrompt, chatId } = req.body;

    if (!message?.trim()) return res.status(400).end();

    message = message.replace(/</g, "&lt;").replace(/>/g, "&gt;");

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    timeout = setTimeout(() => {
      res.write(`data: ${JSON.stringify({ type: "error", message: "Timeout" })}\n\n`);
      res.end();
    }, 30000);

    let isClosed = false;

    req.on("close", () => {
      isClosed = true;
      clearTimeout(timeout);
      res.end();
    });

    res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);

    let chat = chatId
      ? await Chat.findOne({ _id: chatId, userId: req.user._id })
      : null;

    if (!chat) {
      chat = await Chat.create({
        userId: req.user._id,
        title: message.slice(0, 30),
        messages: [],
      });
    }

    let context = "";
    const isPDFMode = systemPrompt?.toLowerCase()?.includes("pdf");

    if (isPDFMode) {
      const pdf = await PDF.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
      context = pdf ? pdf.content.slice(0, 5000) : "";
    }

    const safePrompt = buildPrompt({ message, systemPrompt, context }).slice(0, 8000);

    const result = await retryRequest(() =>
      getModel().generateContentStream(safePrompt)
    );

    let fullText = "";
    let lastSent = "";

    for await (const chunk of result.stream) {
      if (isClosed) break;

      const current = chunk.text();
      if (!current) continue;

      const newText = current.slice(lastSent.length);

      if (newText) {
        fullText += newText;
        lastSent = current;

        res.write(`data: ${JSON.stringify({ type: "chunk", text: newText })}\n\n`);
      }
    }

    if (fullText.trim()) {
      chat.messages.push(
        { role: "user", text: message.trim(), createdAt: new Date() },
        { role: "model", text: fullText, createdAt: new Date() }
      );

      chat.lastMessage = message;
      chat.updatedAt = new Date();

      if (chat.messages.length > MAX_MESSAGES) {
        chat.messages = chat.messages.slice(-MAX_MESSAGES);
      }

      await chat.save();
    }

    res.write(`data: ${JSON.stringify({ type: "done", chatId: chat._id })}\n\n`);
    clearTimeout(timeout);
    res.end();


  } catch (error) {
    console.error("🔥 STREAM ERROR:", error);
    if (timeout) clearTimeout(timeout);


    res.write(`data: ${JSON.stringify({ type: "error", message: "Streaming failed" })}\n\n`);
    res.end();


  }
};

// ===============================
// 🔹 OTHER ROUTES (UNCHANGED)
// ===============================
export const getChats = async (req, res, next) => {
  try {
    const chats = await Chat.find({ userId: req.user._id }).sort({ updatedAt: -1 });
    res.json({ success: true, chats });
  } catch (err) {
    next(err);
  }
};

export const deleteChat = async (req, res, next) => {
  try {
    const deleted = await Chat.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });


    if (!deleted) {
      return res.status(404).json({ success: false, message: "Chat not found" });
    }

    res.json({ success: true, deletedId: req.params.id });


  } catch (err) {
    next(err);
  }
};

export const shareChat = async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });


    if (!chat) {
      return res.status(404).json({ success: false, message: "Chat not found" });
    }

    if (!chat.shareId) chat.shareId = uuidv4();

    chat.isShared = true;
    await chat.save();

    res.json({
      success: true,
      shareLink: `${process.env.FRONTEND_URL}/share/${chat.shareId}`,
    });


  } catch {
    res.status(500).json({ success: false, message: "Error sharing chat" });
  }
};

export const getSharedChat = async (req, res) => {
  try {
    const chat = await Chat.findOne({
      shareId: req.params.shareId,
      isShared: true,
    });


    if (!chat) {
      return res.status(404).json({ success: false, message: "Chat not found" });
    }

    res.json({ success: true, chat });


  } catch {
    res.status(500).json({ success: false });
  }
};

export const renameChat = async (req, res) => {
  try {
    const chat = await Chat.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { title: req.body.title?.trim().slice(0, 60) },
      { new: true }
    );


    res.json({ success: true, chat });


  } catch {
    res.status(500).json({ success: false });
  }
};

export const getSingleChat = async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });


    res.json({ success: true, chat });


  } catch {
    res.status(500).json({ success: false });
  }
};

export const togglePin = async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });


    chat.isPinned = !chat.isPinned;
    await chat.save();

    res.json({ success: true, isPinned: chat.isPinned });


  } catch {
    res.status(500).json({ success: false });
  }
};
