import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import TopNavBar from "../../home/components/topNavBar";
import './auth.css';
import ResetPassword from "../services/resetPassword";

export default function ResetPasswordPage() {

  const [param] = useSearchParams();

  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setconfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!password) return setError("password is required");
    if (!password) return setError("Password is required");
    if (password?.length < 6) return setError("Password must have at least 6 characters");
    if (password !== confirmPassword) return setError("Passwords do not match");

    try{
      const formData = {
        password,
        confirmPassword,
        token : param.get('token')
      }
      const res = await ResetPassword(formData);

      console.log(res);
    }
    catch (err: any) {
      console.log("FULL ERROR:", err);
      console.log("BACKEND MESSAGE:", err.response?.data);
    }
    
    console.log("Forgot password request for:", password);
    setSuccess("If this password is registered, a reset link has been sent.");
  };

  return (
    <div className="auth-page">
      <TopNavBar />

      <div className="auth-wrapper">
        <h1 className="auth-title">Reset Password</h1>

        <form className="auth-form">
          <div className="input-group">
            <label>Password</label>
            <input type="password" placeholder="********" value={password} onChange={e => setPassword(e.target.value)} />
          </div>

          <div className="input-group">
            <label>Confirm password</label>
            <input type="password" placeholder="********" value={confirmPassword} onChange={e => setconfirmPassword(e.target.value)} />
          </div>

          {error && <div className="error">{error}</div>}
          {success && <div className="success">{success}</div>}

          <button type="button" className="auth-btn" onClick={handleClick}>
            Reset password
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