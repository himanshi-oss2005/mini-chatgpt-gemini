import { useState, useEffect, useRef } from "react";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import InputBox from "../components/InputBox";
import API from "../services/api";
import "./ChatPage.css";

const ChatPage = ({ user, onLogout }) => {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [chats, setChats] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [isPDFMode, setIsPDFMode] = useState(false);
  const [mode, setMode] = useState("normal");

  const [isSidebarOpen, setIsSidebarOpen] = useState(
    window.innerWidth >= 768
  );

  const abortControllerRef = useRef(null);
  const fullResponseRef = useRef("");

  // ===============================
  // 📱 Responsive Sidebar
  // ===============================
  useEffect(() => {
    const handleResize = () => {
      // ✅ ONLY auto-open on desktop
      if (window.innerWidth >= 768) {
        setIsSidebarOpen(true);
      }
      // ❌ DO NOT force close on mobile
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") setIsSidebarOpen(false);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  // ===============================
  // 📂 Fetch + Restore Chats 🔥
  // ===============================
  useEffect(() => {
    const loadChats = async () => {
      try {
        const res = await API.get("/chat");
        const allChats = res.data.chats;
        setChats(allChats);

        // 🔥 restore previous chat
        const savedChatId = localStorage.getItem("activeChatId");

        if (savedChatId) {
          const foundChat = allChats.find(
            (chat) => chat._id === savedChatId
          );

          if (foundChat) {
            setCurrentChat(foundChat._id);
            setMessages(foundChat.messages || []);
          }
        }
      } catch (err) {
        console.error("Failed to fetch chats");
      }
    };

    loadChats();
  }, []);

  // ===============================
  // 💾 Save active chat
  // ===============================
  useEffect(() => {
    if (currentChat) {
      localStorage.setItem("activeChatId", currentChat);
    }
  }, [currentChat]);

  // ===============================
  // 🧠 System Prompt
  // ===============================
  const getSystemPrompt = () => {
    if (isPDFMode) return "Answer ONLY using the uploaded PDF content.";

    switch (mode) {
      case "code":
        return "You are a coding expert.";
      case "study":
        return "Explain like a teacher.";
      case "story":
        return "Write engaging stories.";
      default:
        return "You are a helpful AI assistant.";
    }
  };

  // ===============================
  // 💬 Send Message (Streaming)
  // ===============================
  const sendMessage = async () => {
    if (!question.trim() || isTyping) return;

    const token = localStorage.getItem("token");

    setIsTyping(true);
    fullResponseRef.current = "";

    const userMsg = { role: "user", text: question };
    const aiMsg = { role: "model", text: "" };

    setMessages((prev) => [...prev, userMsg, aiMsg]);

    const currentQuestion = question;
    setQuestion("");

    try {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();

      const response = await fetch(
        "http://192.168.1.35:5000/api/chat/stream",
        "http://192.168.1.35:5173" ,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: currentQuestion,
            systemPrompt: getSystemPrompt(),
            chatId: currentChat,
          }),
          signal: abortControllerRef.current.signal,
        }
      );

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n\n");

        for (let line of lines) {
          if (!line.startsWith("data: ")) continue;

          const data = line.replace("data: ", "").trim();
          if (!data) continue;

          try {
            const parsed = JSON.parse(data);

            if (parsed.type === "chunk") {
              setMessages((prev) => {
                const updated = [...prev];
                const lastIndex = updated.length - 1;

                if (lastIndex >= 0) {
                  updated[lastIndex] = {
                    ...updated[lastIndex],
                    text: updated[lastIndex].text + parsed.text,
                  };
                }

                return updated;
              });
            }

            if (parsed.type === "done") {
              setCurrentChat(parsed.chatId);
            }

          } catch (err) {
            console.error("Parse error:", err);
          }
        }
      }

      // 🔄 refresh sidebar chats
      const res = await API.get("/chat");
      setChats(res.data.chats);
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Streaming error:", err);
      }
    } finally {
      setIsTyping(false);
    }
  };

  // ===============================
  // 📎 Upload PDF
  // ===============================
  const handleFileUpload = async (file) => {
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      await API.post("/file/upload", formData);

      setIsPDFMode(true);

      setMessages((prev) => [
        ...prev,
        { role: "user", text: `📎 Uploaded: ${file.name}` },
        { role: "model", text: "PDF ready! Ask me anything 😎" },
      ]);
    } catch (err) {
      console.error("Upload failed", err);
    }
  };

  // ===============================
  // ⛔ Stop Generation
  // ===============================
  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsTyping(false);
    }
  };

  return (
    <div className="app">


      {/* Sidebar */}
      <div
        className={`sidebar-wrapper ${isSidebarOpen ? "open" : "closed"
          }`}
      >
        <Sidebar
          chats={chats}
          setChats={setChats}
          currentChat={currentChat}
          refreshChats={async () => {
            const res = await API.get("/chat");
            setChats(res.data.chats);
          }}

          openChat={(chat, e) => {
            e?.stopPropagation();

            setCurrentChat(chat._id);
            setMessages(chat.messages || []);
            localStorage.setItem("activeChatId", chat._id);
          }}

          newChat={() => {
            setCurrentChat(null);
            setMessages([]);
            setIsPDFMode(false);
            localStorage.removeItem("activeChatId");
          }}

          closeSidebar={() => setIsSidebarOpen(false)}  // 🔥🔥🔥 ADD THIS

          onLogout={onLogout}
        />
      </div>

      {/* Chat Area */}
      <div className="chat-container">
        <div className="top-bar">
          <button
            className="menu-btn"
            onClick={() =>
              setIsSidebarOpen((prev) => !prev)
            }
          >
            ☰
          </button>
          <h2>Mini GPT</h2>
        </div>

        <ChatWindow
          messages={messages}
          isTyping={isTyping}
          onRegenerate={(text) => {
            setQuestion(text);
            setTimeout(sendMessage, 100);
          }}
        />

        <InputBox
          question={question}
          setQuestion={setQuestion}
          sendMessage={sendMessage}
          isTyping={isTyping}
          stopGeneration={stopGeneration}
          handleFileUpload={handleFileUpload}
          mode={mode}
        />
      </div>
    </div>
  );
};

export default ChatPage;