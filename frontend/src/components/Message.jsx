import "./Message.css";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { useState, memo } from "react";

const Message = ({ role, text, isTyping }) => {
  const isUser = role === "user";
  const [copied, setCopied] = useState(false);

  const safeText = text || "";

  // ===============================
  // 📋 Copy full message
  // ===============================
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(safeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  return (
    <div className={`message ${isUser ? "user" : "ai"}`}>

      {/* 🤖 Avatar */}
      <div className="avatar">
        {isUser ? "👤" : "🤖"}
      </div>

      {/* 💬 Bubble */}
      <div className="bubble">

        {/* ✨ Typing Mode (better UI) */}
        {isTyping ? (
          <div className="typing-text">
            {safeText}
            <span className="cursor">▌</span>
          </div>
        ) : (
          <ReactMarkdown
            rehypePlugins={[rehypeSanitize]} // 🔐 security fix
            components={{
              code({ inline, className, children }) {
                const match = /language-(\w+)/.exec(className || "");
                const language = match?.[1] || "javascript";

                return !inline ? (
                  <div className="code-block">
                    <div className="code-header">
                      <span>{language.toUpperCase()}</span>

                      <button
                        className="copy-code-btn"
                        onClick={() =>
                          navigator.clipboard.writeText(
                            String(children).replace(/\n$/, "")
                          )
                        }
                      >
                        📋
                      </button>
                    </div>

                    <SyntaxHighlighter
                      style={oneDark} // 🔥 theme added
                      language={language}
                      PreTag="div"
                    >
                      {String(children).replace(/\n$/, "")}
                    </SyntaxHighlighter>
                  </div>
                ) : (
                  <code className="inline-code">{children}</code>
                );
              },
            }}
          >
            {safeText}
          </ReactMarkdown>
        )}

        {/* 📋 Copy message */}
        {!isUser && !isTyping && safeText && (
          <button className="copy-btn" onClick={handleCopy}>
            {copied ? "✔ Copied" : "📋 Copy"}
          </button>
        )}

      </div>
    </div>
  );
};

// 🔥 Prevent unnecessary re-renders
export default memo(Message);