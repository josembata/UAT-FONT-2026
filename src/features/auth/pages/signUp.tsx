import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HiArrowRight, HiOutlineCheckBadge, HiOutlineDocumentCheck, HiOutlineUserGroup } from "react-icons/hi2";
import { RiSparklingLine } from "react-icons/ri";
import TopNavBar from "../../home/components/topNavBar";
import './auth.css';
import SignUpService from "../services/signUpService";
import { AuthContextProvider } from "../../../stores/authContext";
import LoadingSpinner from "../components/LoadingSpinner";

export default function SignUpPage() {

  const authGlobal = useContext(AuthContextProvider);

  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, isLoading] = useState(false);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setError("");

    if (!username) return setError("Username is required");
    if (!fullname) return setError("Full name is required");
    if (!email) return setError("Email is required");
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return setError("Invalid email format");
    if (!password) return setError("Password is required");
    if (password?.length < 6) return setError("Password must have at least 6 characters");
    if (password !== confirmPassword) return setError("Passwords do not match");

    try {

      isLoading(true);

      const formData = {
        username,
        fullName : fullname, 
        password,
        email,
        confirmPassword
      }

      const res = await SignUpService({ formData });

      console.log("SIGNIN RESPONSE:", res);
      
      if(res?.resendAttemptsLeft){

        const user = {
          name : null, 
          id: null , 
          token: null , 
          email : res.email,
          fullName : null,
          username: null,
          roleCode: null,
          roleName: null
        }

        authGlobal?.setUser(user);
        navigate('/auth/verify-email');
      }

    } catch (err: any) {
      console.log("FULL ERROR:", err);
      const errorData = err.response?.data;
      console.log("BACKEND MESSAGE:", errorData);

      const msg = errorData?.message || "Registration failed. Please try again.";
      setError(msg);
    }
    finally{
      isLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <TopNavBar />

      <div className="auth-shell">
        <section className="auth-showcase">
          <div className="auth-showcase-top">
            <span className="auth-badge">
              <RiSparklingLine />
              Guided Investor Onboarding
            </span>
            <h1>Open the door to a sharper fund experience.</h1>
            <p>
              Register once and step into a cleaner digital operating model for investor records,
              allocations, approvals, subscriptions, and lifecycle reporting.
            </p>

            <div className="auth-metrics">
              <div className="auth-metric">
                <span className="auth-metric-value">Fast</span>
                <span className="auth-metric-label">Account creation</span>
              </div>
              <div className="auth-metric">
                <span className="auth-metric-value">Verified</span>
                <span className="auth-metric-label">Email activation</span>
              </div>
              <div className="auth-metric">
                <span className="auth-metric-value">Structured</span>
                <span className="auth-metric-label">Fund workflows</span>
              </div>
            </div>

            <div className="auth-feature-grid">
              <div className="auth-feature-card">
                <span className="auth-feature-icon">
                  <HiOutlineUserGroup />
                </span>
                <div className="auth-feature-title">Built for real fund teams</div>
                <div className="auth-feature-text">
                  Create profiles that flow into investor operations, servicing, and controlled
                  internal access.
                </div>
              </div>

              <div className="auth-feature-card">
                <span className="auth-feature-icon">
                  <HiOutlineDocumentCheck />
                </span>
                <div className="auth-feature-title">Ready for compliant onboarding</div>
                <div className="auth-feature-text">
                  Start with a polished account setup foundation before verification and full
                  engagement.
                </div>
              </div>
            </div>
          </div>

          <div className="auth-showcase-bottom">
            <div className="auth-trust-band">
              <span className="auth-trust-item">
                <HiOutlineCheckBadge />
                Verification-first activation
              </span>
              <span className="auth-trust-item">
                <HiOutlineDocumentCheck />
                Fund-ready account setup
              </span>
            </div>
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-card">
            <div className="auth-card-head">
              <div>
                <span className="auth-kicker">
                  <HiOutlineCheckBadge />
                  Create Access
                </span>
                <h2 className="auth-title">Open your account</h2>
                <p className="auth-subtitle">
                  Set up your credentials and register the identity details used across your fund
                  workspace.
                </p>
              </div>
              <span className="auth-chip">Polished onboarding</span>
            </div>

            <form className="auth-form">
              <div className="auth-grid">
                <div className="input-group">
                  <label>Username</label>
                  <input type="text" placeholder="Choose a username" value={username} onChange={e => setUsername(e.target.value)} />
                </div>

                <div className="input-group">
                  <label>Full Name</label>
                  <input type="text" placeholder="Enter your full name" value={fullname} onChange={e => setFullname(e.target.value)} />
                </div>

                <div className="input-group input-group-full">
                  <label>Email</label>
                  <input type="email" placeholder="name@firm.com" value={email} onChange={e => setEmail(e.target.value)} />
                </div>

                <div className="input-group">
                  <label>Password</label>
                  <input type="password" placeholder="Create a password" value={password} onChange={e => setPassword(e.target.value)} />
                </div>

                <div className="input-group">
                  <label>Confirm Password</label>
                  <input type="password" placeholder="Repeat your password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
                </div>
              </div>

              <div className="auth-inline-note">
                <HiOutlineCheckBadge />
                Your email will be verified before the account moves into active fund access.
              </div>

              {error && <div className="error">{error}</div>}

              <div className="auth-actions">
                <button type="button" className="auth-btn" onClick={handleClick}>
                  {loading ? <LoadingSpinner/> : <><span>Create Account</span><HiArrowRight /></>}
                </button>
              </div>

              <div className="auth-links">
                <span className="link-text" onClick={() => navigate("/auth/sign-in")}>
                  Already have an account? Sign in
                </span>
              </div>

              <div className="auth-footer-note">
                Registration is the first step. Email verification completes activation and routes
                you into the main fund operations environment.
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
