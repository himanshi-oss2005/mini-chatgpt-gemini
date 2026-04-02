import fs from "fs/promises";
import pdfParse from "pdf-parse/lib/pdf-parse.js";

export const extractPDFChunks = (text) => {
  try {
    if (!text) {
      throw new Error("No text found in PDF");
    }

    // 🔥 Clean text
    const cleanedText = text.replace(/\s+/g, " ").trim();

    // 🔥 Split into chunks (500 chars each)
    const chunkSize = 500;
    const chunks = [];

    for (let i = 0; i < cleanedText.length; i += chunkSize) {
      chunks.push(cleanedText.slice(i, i + chunkSize));
    }

    return chunks;

  } catch (error) {
    console.error("PDF Extraction Error:", error.message);
    throw new Error("Failed to extract PDF text");
  }
};