import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { HiArrowRight, HiOutlineEnvelope, HiOutlineKey, HiOutlineShieldCheck } from "react-icons/hi2";
import { RiSparklingLine } from "react-icons/ri";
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

      <div className="auth-shell">
        <section className="auth-showcase">
          <div className="auth-showcase-top">
            <span className="auth-badge">
              <RiSparklingLine />
              Recovery Flow
            </span>
            <h1>Restore access without friction.</h1>
            <p>
              Request a secure reset path and continue into your fund workspace with minimal delay
              and clear identity handling.
            </p>

            <div className="auth-feature-grid">
              <div className="auth-feature-card">
                <span className="auth-feature-icon">
                  <HiOutlineEnvelope />
                </span>
                <div className="auth-feature-title">Email-based recovery</div>
                <div className="auth-feature-text">
                  We send the recovery link to the registered address associated with the account.
                </div>
              </div>

              <div className="auth-feature-card">
                <span className="auth-feature-icon">
                  <HiOutlineShieldCheck />
                </span>
                <div className="auth-feature-title">Security first</div>
                <div className="auth-feature-text">
                  Recovery remains controlled so sensitive fund access is not exposed to the wrong
                  hands.
                </div>
              </div>
            </div>
          </div>

          <div className="auth-showcase-bottom">
            <div className="auth-trust-band">
              <span className="auth-trust-item">
                <HiOutlineKey />
                Managed credential reset
              </span>
            </div>
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-card">
            <div className="auth-card-head">
              <div>
                <span className="auth-kicker">
                  <HiOutlineKey />
                  Password Recovery
                </span>
                <h2 className="auth-title">Forgot password</h2>
                <p className="auth-subtitle">
                  Enter the email tied to your account and we&apos;ll send a recovery link if it
                  exists in the system.
                </p>
              </div>
              <span className="auth-chip">Controlled recovery</span>
            </div>

            <form className="auth-form">
              <div className="input-group">
                <label>Email</label>
                <input type="email" placeholder="name@firm.com" value={email} onChange={e => setEmail(e.target.value)} />
              </div>

              <div className="auth-inline-note">
                <HiOutlineShieldCheck />
                Recovery requests are validated through your registered email channel.
              </div>

              {error && <div className="error">{error}</div>}
              {success && <div className="success">{success}</div>}

              <div className="auth-actions">
                <button type="button" className="auth-btn" onClick={handleClick}>
                  Send Reset Link
                  <HiArrowRight />
                </button>
              </div>

              <div className="auth-links">
                <span className="link-text" onClick={() => navigate("/auth/sign-in")}>
                  Back to Sign In
                </span>
                <span className="link-text" onClick={() => navigate("/auth/sign-up")}>
                  Don&apos;t have an account? Create one
                </span>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
