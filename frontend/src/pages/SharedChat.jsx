import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import API from "../services/api";
import "./SharedChat.css"

const SharedChat = () => {
  const { shareId } = useParams();
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    const fetchSharedChat = async () => {
      try {
        const res = await API.get(`/chat/share/${shareId}`);

        console.log("FULL RESPONSE:", res.data);
        console.log("CHAT:", res.data.chat);
        console.log("MESSAGES:", res.data.chat?.messages);

        const chatData = res.data?.chat;

        if (chatData?.messages && Array.isArray(chatData.messages)) {
          setMessages(chatData.messages);
        } else {
          console.warn("Invalid messages format:", chatData);
          setMessages([]);
        }
      } catch (err) {
        console.error("Failed to load shared chat", err);
      }
    };

    if (shareId) {
      fetchSharedChat();
    }
  }, [shareId]);

  return (

    
  <div className="shared-container">
    <div className="shared-header">🔗 Shared Chat</div>

    {messages.length === 0 ? (
      <p className="empty-msg">No messages found</p>
    ) : (
      <div className="shared-messages">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`shared-row ${msg.role === "user" ? "user" : "ai"}`}
          >
            <div className="shared-bubble">
              <span className="role">
                {msg.role === "user" ? "You" : "AI"}
              </span>
              <p>{msg.text || msg.content}</p>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);
  ;
};

export default SharedChat;