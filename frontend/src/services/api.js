import axios from "axios";

// ===============================
// 🔥 BASE URL
// ===============================
const BASE_URL = import.meta.env.VITE_API_URL;

if (import.meta.env.DEV) {
  console.log("✅ API URL:", BASE_URL);
}

// ===============================
// 🔹 AXIOS INSTANCE
// ===============================
const API = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: 20000,
});

// ===============================
// 🔐 REQUEST INTERCEPTOR
// ===============================
API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");

  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }

  if (import.meta.env.DEV) {
    console.log("🚀", req.method?.toUpperCase(), req.url);
  }

  return req;
});

// ===============================
// ⚠️ RESPONSE INTERCEPTOR
// ===============================
API.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;

    if (status === 401) {
      localStorage.removeItem("token");

      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    if (import.meta.env.DEV) {
      console.error(
        "❌ API Error:",
        error?.response?.data || error.message
      );
    }

    return Promise.reject({
      message: error?.response?.data?.message || error.message,
      status,
    });
  }
);

// ===============================
// 🚀 API METHODS
// ===============================
export const chatAPI = {
  // 💬 Normal Chat
  sendMessage: (data) => API.post("/chat", data),

  // 🔥 Streaming Chat (FIXED)
  streamMessage: async (data) => {
    const token = localStorage.getItem("token");

    const response = await fetch(
      `${BASE_URL}/chat/stream`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );

    return response;
  },

  // 📂 Chats
  getChats: () => API.get("/chat"),
  getChat: (id) => API.get(`/chat/${id}`),

  // ✏️ Rename
  renameChat: (id, title) =>
    API.put(`/chat/${id}/rename`, { title }),

  // 🗑 Delete
  deleteChat: (id) => API.delete(`/chat/${id}`),

  // 🔗 Share
  shareChat: (id) => API.post(`/chat/${id}/share`),
};

export default API;