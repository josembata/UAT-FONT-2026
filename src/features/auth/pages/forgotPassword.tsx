import { useState } from "react";
import { useNavigate } from "react-router-dom";
import TopNavBar from "../../home/components/topNavBar";
import './auth.css';
import requsetPasswordReset from "../services/requestPasswordReset";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email) return setError("Email is required");
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return setError("Invalid email format");

    try{
      const formData = {
        email
      }
      const res = requsetPasswordReset(formData);

      console.log(res);
    }
    catch (err: any) {
      console.log("FULL ERROR:", err);
      console.log("BACKEND MESSAGE:", err.response?.data);
    }
    
    console.log("Forgot password request for:", email);
    setSuccess("If this email is registered, a reset link has been sent.");
  };

  return (
    <div className="auth-page">
      <TopNavBar />

      <div className="auth-wrapper">
        <h1 className="auth-title">Forgot Password</h1>

        <form className="auth-form">
          <div className="input-group">
            <label>Email</label>
            <input type="email" placeholder="email@example.com" value={email} onChange={e => setEmail(e.target.value)} />
          </div>

          {error && <div className="error">{error}</div>}
          {success && <div className="success">{success}</div>}

          <button type="button" className="auth-btn" onClick={handleClick}>
            Send Reset Link
          </button>

          <span className="link-text" onClick={() => navigate("/auth/sign-in")}>
            Back to Sign In
          </span>

          <span className="link-text" onClick={() => navigate("/auth/sign-up")}>
            Don't have an account? Sign Up
          </span>
        </form>
      </div>
    </div>
  );
}