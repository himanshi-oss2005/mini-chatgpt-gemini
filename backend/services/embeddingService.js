import { GoogleGenerativeAI } from "@google/generative-ai";
import { GEMINI_API_KEY } from "../config/env.js";

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

export const createEmbedding = async (text) => {
  try {
    // simple numeric vector from text
    return text
      .split("")
      .slice(0, 200)
      .map((char) => char.charCodeAt(0) / 255);

  } catch (error) {
    console.error("Embedding Error:", error.message);
    throw new Error("Failed to create embedding");
  }
};