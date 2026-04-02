import express from "express";
const router = express.Router();

import upload from "../middleware/upload.js";
import auth from "../middleware/authMiddleware.js";
import { uploadPDF, askPDF } from "../controllers/fileController.js";

// Test route
router.get("/", (req, res) => {
  res.send("File route working");
});

// Upload PDF
router.post("/upload", auth, upload.single("file"), uploadPDF);

// Ask question from PDF
router.post("/ask", auth, askPDF);

export default router;