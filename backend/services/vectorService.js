// Cosine similarity function
const cosineSimilarity = (vecA, vecB) => {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);

  return dotProduct / (normA * normB);
};

// Main function to find best matching chunks
const findRelevantChunks = (queryEmbedding, chunkEmbeddings, chunks, topK = 3) => {
  try {
    const scores = chunkEmbeddings.map((embedding, index) => {
      const score = cosineSimilarity(queryEmbedding, embedding);
      return { score, text: chunks[index] };
    });

    // Sort by highest similarity
    scores.sort((a, b) => b.score - a.score);

    // Return top K chunks
    return scores.slice(0, topK).map(item => item.text);

  } catch (error) {
    console.error("Vector Search Error:", error.message);
    throw new Error("Failed to find relevant chunks");
  }
};

module.exports = { findRelevantChunks };