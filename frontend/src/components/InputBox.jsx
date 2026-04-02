import { useRef, useEffect, useState } from "react";
import "./InputBox.css";

const InputBox = ({
  question,
  setQuestion,
  sendMessage,
  isTyping,
  handleFileUpload,
  mode,
}) => {
  const fileRef = useRef();
  const textRef = useRef();

  const [isListening, setIsListening] = useState(false);

  // 🔥 Auto resize
  useEffect(() => {
    if (textRef.current) {
      textRef.current.style.height = "auto";
      textRef.current.style.height =
        textRef.current.scrollHeight + "px";
    }
  }, [question]);

  const handleSend = () => {
    if (!question.trim() || isTyping) return;
    sendMessage();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // 🎤 Voice
  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice not supported");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";

    recognition.start();
    setIsListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuestion((prev) => prev + " " + transcript);
    };

    recognition.onend = () => {
      setIsListening(false);
    };
  };

  const getPlaceholder = () => {
    switch (mode) {
      case "code":
        return "Ask for code...";
      case "study":
        return "Ask to learn...";
      case "story":
        return "Tell a story idea...";
      default:
        return "Message AI...";
    }
  };

  return (
    <div className="input-wrapper">

      <div className="input-container">

        {/* 📎 Upload */}
        <button
          className="icon-btn"
          onClick={() => fileRef.current.click()}
          title="Upload"
        >
          📎
        </button>

        <input
          type="file"
          ref={fileRef}
          hidden
          onChange={(e) => handleFileUpload(e.target.files[0])}
        />

        {/* 💬 TEXT */}
        <textarea
          ref={textRef}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={getPlaceholder()}
          rows={1}
        />

        {/* 🎤 Voice */}
        <button
          className={`icon-btn ${isListening ? "listening" : ""}`}
          onClick={startListening}
          title="Voice"
        >
          🎤
        </button>

        {/* 🚀 Send */}
        <button
          className="send-btn"
          onClick={handleSend}
          disabled={isTyping || !question.trim()}
        >
          {isTyping ? "⏳" : "➤"}
        </button>

      </div>
    </div>
  );
};

export default InputBox;