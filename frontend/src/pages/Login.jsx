import { useState } from "react";
import API from "../services/api";
import { useNavigate } from "react-router-dom";
import "./Auth.css";

const Login = ({ setIsAuth, setUser }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault(); // 🔥 prevent page reload

    if (!email || !password) {
      return setError("Please fill all fields");
    }

    setLoading(true);
    setError("");

    try {
      const res = await API.post("/auth/login", {
        email,
        password,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));

      setIsAuth(true);
      setUser(res.data.user);

      navigate("/");

      // ✅ Store token
      localStorage.setItem("token", res.data.token);

      // 🔥 Store user data (VERY IMPORTANT)
      localStorage.setItem("user", JSON.stringify(res.data.user));

      // ✅ Update global state instantly
      setIsAuth(true);
      setUser(res.data.user);

      // 🔥 Better navigation (no full reload)
      navigate("/");

    } catch (err) {
      setError(err.response?.data?.error || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>Welcome Back 👋</h2>

        {error && <p className="error">{error}</p>}

        {/* 🔥 FORM ADDED */}
        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="switch" onClick={() => navigate("/signup")}>
          Don't have an account? <span>Signup</span>
        </p>
      </div>
    </div>
  );
};

export default Login;