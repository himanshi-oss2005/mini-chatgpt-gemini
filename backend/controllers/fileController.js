import { extractPDFChunks } from "../services/pdfService.js";
import { createEmbedding } from "../services/embeddingService.js";
import { findRelevantChunks } from "../services/vectorService.js";
import { getModel } from "../utils/geminiClient.js";
import PDF from "../models/pdfModel.js";
import fs from "fs";
import pdfParse from "pdf-parse/lib/pdf-parse.js"

// Temporary in-memory storage
let chunks = [];
let chunkEmbeddings = [];

// 📤 Upload PDF
export const uploadPDF = async (req, res) => {
  try {
    console.log("FILE:", req.file); // 🔍 debug

    if (!req.file || !req.file.path) {
      return res.status(400).json({ message: "File upload failed" });
    }

    const dataBuffer = fs.readFileSync(req.file.path);
    const pdfData = await pdfParse(dataBuffer);

    const text = pdfData.text;

    await PDF.create({
      userId: req.user._id,
      content: text,
    });

    // 🔥 chunk processing
    chunks = extractPDFChunks(text);

    chunkEmbeddings = await Promise.all(
      chunks.map(chunk => createEmbedding(chunk))
    );

    res.json({
      success: true,
      message: "PDF uploaded & processed",
    });

  } catch (error) {
    console.error("PDF ERROR:", error);

    res.status(500).json({ message: "PDF processing failed" });
  }
};


// ❓ Ask question from PDF
export const askPDF = async (req, res) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ error: "Question is required" });
    }

    if (!chunks.length) {
      return res.status(400).json({ error: "Upload a PDF first" });
    }

    console.log("QUESTION:", question);

    // 1. Embed question
    const queryEmbedding = await createEmbedding(question);

    // 2. Get best chunks
    const bestChunks = findRelevantChunks(
      queryEmbedding,
      chunkEmbeddings,
      chunks,
      3
    );

    // 🔥 IMPROVED PROMPT (better answers)
    const prompt = `
You are an AI assistant. Answer ONLY from the given context.
If the answer is not in the context, say "I don't know".

Context:
${bestChunks.join("\n\n")}

Question:
${question}
`;

    // 4. Gemini response
    const model = getModel();
    const result = await model.generateContent(prompt);

    const answer = result.response.text();

    res.json({ answer });

  } catch (error) {
    console.error("ASK ERROR:", error.message);

    res.status(500).json({
      error: "AI error",
    });
  }
};