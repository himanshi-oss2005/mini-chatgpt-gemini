import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";

import SharedChat from "./pages/SharedChat";
import ChatPage from "./pages/ChatPage";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

// 🔐 Private Route
const PrivateRoute = ({ children, isAuth }) => {
  return isAuth ? children : <Navigate to="/login" replace />;
};

// 🔓 Public Route
const PublicRoute = ({ children, isAuth }) => {
  return !isAuth ? children : <Navigate to="/" replace />;
};

function App() {
  const [isAuth, setIsAuth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  // ✅ Check auth on app load
  useEffect(() => {
    const checkAuth = () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setLoading(false);
          return;
        }

        const storedUser = localStorage.getItem("user");

        setIsAuth(true);
        setUser(storedUser ? JSON.parse(storedUser) : { name: "User" });
      } catch (err) {
        handleLogout();
      }

      setLoading(false);
    };

    checkAuth();
  }, []);

  // ✅ Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setIsAuth(false);
    setUser(null);
  };

  // ⏳ Loading screen (prevents flicker)
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <h1 className="text-xl font-semibold animate-pulse">
          Loading your AI assistant...
        </h1>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* 🌍 Public Shared Chat */}
        <Route path="/share/:shareId" element={<SharedChat />} />

        {/* 🔒 Protected Chat */}
        <Route
          path="/"
          element={
            <PrivateRoute isAuth={isAuth}>
              <ChatPage user={user} onLogout={handleLogout} />
            </PrivateRoute>
          }
        />

        {/* 🔓 Auth Routes */}
        <Route
          path="/login"
          element={
            <PublicRoute isAuth={isAuth}>
              <Login setIsAuth={setIsAuth} setUser={setUser} />
            </PublicRoute>
          }
        />

        <Route
          path="/signup"
          element={
            <PublicRoute isAuth={isAuth}>
              <Signup setIsAuth={setIsAuth} setUser={setUser} />
            </PublicRoute>
          }
        />

        {/* ❌ 404 Route (fixed) */}
        <Route
          path="*"
          element={
            isAuth ? <Navigate to="/" replace /> : <Navigate to="/login" replace />
          }
        />
      </Routes>
    </Router>
  );
}

export default App;