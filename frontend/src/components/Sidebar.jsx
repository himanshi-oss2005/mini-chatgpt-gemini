import "./Sidebar.css";
import { useState, useEffect, useRef } from "react";
import { chatAPI } from "../services/api";

const Sidebar = ({
  chats,
  setChats,
  newChat,
  openChat,
  currentChat,
  refreshChats,
  onLogout,
  closeSidebar,
}) => {
  const [editingId, setEditingId] = useState(null);
  const [newTitle, setNewTitle] = useState("");
  const [loadingId, setLoadingId] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const menuRef = useRef(null);

  const isEditingRef = useRef(false);  // 🔥 ADD

  // 🗑️ DELETE CHAT (UNCHANGED)
  const deleteChat = async (id, e) => {
    e.stopPropagation();

    if (!window.confirm("Delete this chat?")) return;

    setLoadingId(id);

    setChats((prev) => prev.filter((chat) => chat._id !== id));

    try {
      await chatAPI.deleteChat(id);
    } catch (err) {
      console.error("Delete failed:", err);
      refreshChats();
    } finally {
      setLoadingId(null);
    }
  };

  // ✏️ START EDITING (FIXED)
  const startEditing = (chat, e) => {
    e.stopPropagation();
    e.preventDefault();

    isEditingRef.current = true;  // 🔥 LOCK

    setEditingId(chat._id);
    setNewTitle(chat.title || "");
    setOpenMenuId(null);
  };

  // 💾 SAVE TITLE (UNCHANGED LOGIC)
  const saveTitle = async (id) => {
    if (!newTitle.trim()) {
      setEditingId(null);
      isEditingRef.current = false; // 🔥 UNLOCK
      return;
    }

    const trimmed = newTitle.trim();
    setSavingId(id);

    setChats((prev) =>
      prev.map((chat) =>
        chat._id === id ? { ...chat, title: trimmed } : chat
      )
    );

    setEditingId(null);

    try {
      await chatAPI.renameChat(id, trimmed);
    } catch (err) {
      console.error("Rename failed:", err);
      refreshChats();
    } finally {
      setSavingId(null);
      isEditingRef.current = false; // 🔥 UNLOCK
    }
  };

  // 🔗 SHARE CHAT (FIXED ROBUSTLY)
  const shareChat = async (id, e) => {
    e.stopPropagation();

    try {
      const res = await chatAPI.shareChat(id);
      console.log("🔥 SHARE RESPONSE:", res.data);

      const link = res.data?.shareLink;

      if (!link) {
        alert("❌ No link received");
        return;
      }

      // ✅ SAFE CLIPBOARD HANDLING
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(link);
        alert("✅ Link copied!");
      } else {
        // 🔥 FALLBACK (IMPORTANT)
        const textArea = document.createElement("textarea");
        textArea.value = link;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);

        alert("✅ Link copied (fallback)!");
      }

    } catch (err) {
      console.error("🔥 SHARE ERROR:", err.response?.data || err.message);
      alert("❌ Share failed");
    }
  };
  // 🔥 OUTSIDE CLICK (FIXED MAIN BUG)
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!menuRef.current) return;

      // 🔥 BLOCK while editing
      if (isEditingRef.current) return;

      if (!menuRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  return (
    <div className="sidebar"
      onClick={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}>
      {/* ➕ NEW CHAT */}
      <button
        className="new-chat-btn"
        onClick={() => {
          newChat();

          if (window.innerWidth < 768) {
            closeSidebar(); // ✅ ADD THIS
          }
        }}
      >
        + New Chat
      </button>

      {/* 💬 CHAT LIST */}
      <div className="chat-list" ref={menuRef}>
        {chats.length === 0 ? (
          <p className="empty">No chats yet</p>
        ) : (
          chats.map((chat) => {
            const isActive = currentChat === chat._id;

            return (
              <div
                key={chat._id}
                className={`chat-item ${isActive ? "active" : ""}`}
                onClick={(e) => e.stopPropagation()}
              >
                {/* ✏️ EDIT MODE */}
                {String(editingId) === String(chat._id) ? (
                  <input
                    className="chat-input"
                    value={newTitle}
                    autoFocus

                    onChange={(e) => setNewTitle(e.target.value)}

                    // 🔥 BLOCK ALL TOUCH EVENTS
                    onTouchStart={(e) => {
                      e.stopPropagation();
                    }}

                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}

                    // 🔥 VERY IMPORTANT
                    onFocus={(e) => {
                      e.stopPropagation();
                    }}

                    // 🔥 DELAY SAVE (MOBILE FIX)
                    onBlur={() => {
                      setTimeout(() => {
                        if (isEditingRef.current) {
                          saveTitle(chat._id);
                        }
                      }, 200);
                    }}

                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveTitle(chat._id);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                  />
                ) : (
                  <span
                    className="chat-title"
                    onClick={(e) => {
                      e.stopPropagation();
                      openChat(chat);

                      if (window.innerWidth < 768) {
                        closeSidebar(); // ✅ CLEAN FIX
                      }
                    }}
                  >
                    {savingId === chat._id
                      ? "✔ Saved"
                      : chat.title || "New Chat"}
                  </span>
                )}

                {/* ⋮ MENU BUTTON */}
                <button
                  className="chat-menu-btn"
                  onTouchStart={(e) => e.stopPropagation()} // 🔥 ADD
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuId((prev) =>
                      prev === chat._id ? null : chat._id
                    );
                  }}
                >
                  ⋮
                </button>

                {/* 🔽 DROPDOWN */}
                {openMenuId === chat._id && (
                  <div
                    className="dropdown"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button onClick={(e) => startEditing(chat, e)}>
                      ✏️ Rename
                    </button>

                    <button onClick={(e) => shareChat(chat._id, e)}>
                      🔗 Share
                    </button>

                    <button onClick={(e) => deleteChat(chat._id, e)}>
                      {loadingId === chat._id
                        ? "Deleting..."
                        : "🗑 Delete"}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* 🚪 LOGOUT */}
      <button className="logout-btn" onClick={onLogout}>
        Logout
      </button>
    </div>
  );
};

export default Sidebar;
