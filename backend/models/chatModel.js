import mongoose from "mongoose";
// ===============================
// 🔹 MESSAGE SCHEMA
// ===============================
const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "model"],
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
    reactions: {
      type: [String],
      default: [],
    },
    messageId: String,
    isStreaming: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);


// ===============================
// 🔹 CHAT SCHEMA
// ===============================
const chatSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: "New Chat",
      trim: true,
      maxlength: 60, // 🔥 prevents UI break
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    messages: {
      type: [messageSchema],
      default: [],
    },

    lastMessage: {
      type: String,
      default: "",
    },

    messageCount: {
      type: Number,
      default: 0,
    },

    isPinned: {
      type: Boolean,
      default: false,
    },

    isFavorite: {
      type: Boolean,
      default: false,
    },

    // 🔥 SHARE SYSTEM (FIXED)
    shareId: {
      type: String,
      unique: true,
      sparse: true, // allows null values
    },

    isShared: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);


// ===============================
// 🔥 INDEXES
// ===============================
chatSchema.index({ userId: 1, updatedAt: -1 });
chatSchema.index({ shareId: 1 });


// ===============================
// 🔥 MIDDLEWARE
// ===============================
chatSchema.pre("save", function () {
  if (this.messages.length > 0) {
    this.messageCount = this.messages.length;
    this.lastMessage = this.messages[this.messages.length - 1].text;

    // 🔥 AUTO TITLE (first message)
    if (this.title === "New Chat") {
      this.title = this.messages[0].text.slice(0, 40);
    }
  }
});


// ===============================
// 🔥 STATIC METHOD (SECURITY)
// ===============================
chatSchema.statics.findUserChat = function (chatId, userId) {
  return this.findOne({ _id: chatId, userId });
};


// ===============================
const Chat =
  mongoose.models.Chat || mongoose.model("Chat", chatSchema);

export default Chat;