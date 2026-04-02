import mongoose from "mongoose";

const pdfSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  content: {
    type: String, // full extracted text
    required: true,
  },
}, { timestamps: true });

export default mongoose.model("PDF", pdfSchema);