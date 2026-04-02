export const buildPrompt = ({ message, systemPrompt, context }) => {
  return `
${systemPrompt || "You are a helpful AI assistant."}

Rules:
- Give structured answers
- Use markdown
- Use code blocks if needed
${context ? "- Use ONLY provided context" : ""}

${context ? `Context:\n${context}` : ""}

User Question:
${message.trim()}
`;
};