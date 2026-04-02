import { useEffect, useRef, useMemo, useState } from "react";
import Message from "./Message";
import "./ChatWindow.css";

const ChatWindow = ({ messages, isTyping, onRegenerate }) => {
  const endRef = useRef(null);
  const containerRef = useRef(null);

  const [autoScroll, setAutoScroll] = useState(true);

  // ===============================
  // 🔥 Smart Auto Scroll
  // ===============================
  useEffect(() => {
    if (autoScroll) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // ===============================
  // 🧠 Detect user scroll
  // ===============================
  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;

    const isNearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight < 100;

    setAutoScroll(isNearBottom);
  };

  // ===============================
  // 🔁 Last user message
  // ===============================
  const lastUserMessage = useMemo(() => {
    return [...messages].reverse().find((msg) => msg.role === "user");
  }, [messages]);

  return (
    <div className="chat-window">

      {messages.length === 0 ? (
        // ===============================
        // 🧠 EMPTY STATE
        // ===============================
        <div className="empty-state">
          <h1>✨ Your AI Assistant</h1>
          <p>Ask anything. Learn faster. Build smarter.</p>

          <div className="suggestions">
            <button onClick={() => onRegenerate("Explain DBMS in simple terms")}>
              💡 Explain DBMS
            </button>

            <button onClick={() => onRegenerate("Help me build a React app step by step")}>
              🚀 Build React App
            </button>

            <button onClick={() => onRegenerate("Create a GATE study plan for 3 months")}>
              📚 GATE Plan
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* ===============================
              💬 MESSAGES
          =============================== */}
          <div
            className="messages-container"
            ref={containerRef}
            onScroll={handleScroll}
          >
            {messages.map((msg, i) => (
              <Message
                key={msg._id || i}
                role={msg.role}
                text={msg.text}
                isTyping={isTyping && i === messages.length - 1}
              />
            ))}
            <div ref={endRef} />
          </div>

          {/* ===============================
              🔁 REGENERATE
          =============================== */}
          {!isTyping && lastUserMessage && (
            <div className="regenerate-container">
              <button
                className="regenerate-btn"
                onClick={() => onRegenerate(lastUserMessage.text)}
              >
                🔁 Regenerate Response
              </button>
            </div>
          )}
        </>
      )}

      {/* ===============================
          🤖 OPTIONAL TYPING (DISABLED)
      =============================== */}
      {/* 
      Remove this because streaming already shows response live
      */}
    </div>
  );
};

export default ChatWindow;