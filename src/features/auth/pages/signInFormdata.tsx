import { useState } from "react";
import { useNavigate } from "react-router-dom";
import TopNavBar from "../../home/components/topNavBar";
import './auth.css';
import SignInService from "../services/signInService";

export default function SignInPage() {


  const navigate = useNavigate();
  const [username, setusername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
  e.preventDefault();
  setError("");

  if (!username) return setError("Username is required");
  if (!password) return setError("Password is required");

  try {
    const res = await SignInService({
      formData: {
        username,
        password,
      },
    });

    console.log("LOGIN RESPONSE:", res);
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    setError("Login failed");
  }
};


  return (
    <div className="auth-page">
      <TopNavBar />

      <div className="auth-wrapper">
        <h1 className="auth-title">Welcome</h1>

        <form className="auth-form">
          <div className="input-group">
            <label>Username</label>
            <input
              type="text"
              placeholder="username"
              value={username}
              onChange={(e) => setusername(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input
              type="password"
              placeholder="********"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="error">{error}</div>}

          <button type="button" className="auth-btn" onClick={handleClick}>
            Sign In
          </button>

          <span className="link-text" onClick={() => navigate("/auth/forgot-password")}>
            Forgot password?
          </span>

          <span className="link-text" onClick={() => navigate("/auth/sign-up")}>
            Don't have an account? Sign Up
          </span>
        </form>
      </div>
    </div>
  );
}