import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing in .env");
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// 🔁 Retry helper (prevents random failures)
const retryRequest = async (fn, retries = 2) => {
  try {
    return await fn();
  } catch (err) {
    if (retries === 0) throw err;
    return retryRequest(fn, retries - 1);
  }
};

// 🔹 Base model config
const getModel = () => {
  return genAI.getGenerativeModel({
    model: "gemini-2.5-flash",

    systemInstruction: `
You are an advanced AI assistant like ChatGPT.
- Be clear, helpful, and concise.
- Give structured answers when needed.
- Avoid repetition.
- If unsure, say you don't know.
- Adapt tone based on user query.
`,

    generationConfig: {
      temperature: 0.7,
      topP: 0.9,
      maxOutputTokens: 1024,
      candidateCount: 1,
    },

    safetySettings: [
      {
        category: "HARM_CATEGORY_HARASSMENT",
        threshold: "BLOCK_MEDIUM_AND_ABOVE",
      },
      {
        category: "HARM_CATEGORY_HATE_SPEECH",
        threshold: "BLOCK_MEDIUM_AND_ABOVE",
      },
    ],
  });
};

// 🔹 Chat with history
const startChatSession = (history = []) => {
  const model = getModel();

  const safeHistory = (history || [])
    .filter(
      (msg) =>
        msg &&
        msg.parts &&
        Array.isArray(msg.parts) &&
        msg.parts[0] &&
        typeof msg.parts[0].text === "string" &&
        msg.parts[0].text.trim().length > 0
    )
    .map((msg) => ({
      role: msg.role === "model" ? "model" : "user",
      parts: [{ text: msg.parts[0].text.trim().slice(0, 2000) }],
    }));

  return model.startChat({
    history: safeHistory,
  });
};

export { getModel, startChatSession, genAI, retryRequest };

