import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { HiArrowRight, HiOutlineKey, HiOutlineLockClosed, HiOutlineShieldCheck } from "react-icons/hi2";
import { RiSparklingLine } from "react-icons/ri";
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

      <div className="auth-shell">
        <section className="auth-showcase">
          <div className="auth-showcase-top">
            <span className="auth-badge">
              <RiSparklingLine />
              Credential Renewal
            </span>
            <h1>Re-enter the platform with confidence.</h1>
            <p>
              Set a fresh password and return to the same premium operational workspace with a
              safer security posture.
            </p>

            <div className="auth-feature-grid">
              <div className="auth-feature-card">
                <span className="auth-feature-icon">
                  <HiOutlineLockClosed />
                </span>
                <div className="auth-feature-title">Fresh access credentials</div>
                <div className="auth-feature-text">
                  Replace the previous password with a secure one suited for ongoing fund work.
                </div>
              </div>

              <div className="auth-feature-card">
                <span className="auth-feature-icon">
                  <HiOutlineShieldCheck />
                </span>
                <div className="auth-feature-title">Safer return path</div>
                <div className="auth-feature-text">
                  Reset steps are contained and linked to the recovery token delivered to you.
                </div>
              </div>
            </div>
          </div>

          <div className="auth-showcase-bottom">
            <div className="auth-trust-band">
              <span className="auth-trust-item">
                <HiOutlineKey />
                Protected reset token flow
              </span>
            </div>
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-card">
            <div className="auth-card-head">
              <div>
                <span className="auth-kicker">
                  <HiOutlineLockClosed />
                  Reset Credentials
                </span>
                <h2 className="auth-title">Reset password</h2>
                <p className="auth-subtitle">
                  Create a new password for your account to continue into the fund administration
                  environment.
                </p>
              </div>
              <span className="auth-chip">Secure reset</span>
            </div>

            <form className="auth-form">
              <div className="auth-grid">
                <div className="input-group input-group-full">
                  <label>Password</label>
                  <input type="password" placeholder="Create a new password" value={password} onChange={e => setPassword(e.target.value)} />
                </div>

                <div className="input-group input-group-full">
                  <label>Confirm password</label>
                  <input type="password" placeholder="Repeat the new password" value={confirmPassword} onChange={e => setconfirmPassword(e.target.value)} />
                </div>
              </div>

              <div className="auth-inline-note">
                <HiOutlineShieldCheck />
                Choose a password you can manage securely for repeated operational access.
              </div>

              {error && <div className="error">{error}</div>}
              {success && <div className="success">{success}</div>}

              <div className="auth-actions">
                <button type="button" className="auth-btn" onClick={handleClick}>
                  Reset Password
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
