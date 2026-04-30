import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HiArrowRight, HiOutlineChartBarSquare, HiOutlineLockClosed, HiOutlineShieldCheck } from "react-icons/hi2";
import { RiSparklingLine } from "react-icons/ri";
import TopNavBar from "../../home/components/topNavBar";
import './auth.css';
import SignInService from "../services/signInService";
import { AuthContextProvider } from "../../../stores/authContext";

export default function SignInPage() {
 
  const authdata = useContext(AuthContextProvider);

  const navigate = useNavigate();
  const [username, setusername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
  e.preventDefault();
  setError("");

  if (!username.trim()) return setError("Username is required");
  if (!password) return setError("Password is required");

  try {

    const formData = {
      username: username.trim(), password
    }

    const res = await SignInService({ formData });

    console.log("LOGIN RESPONSE:", res);

    authdata?.setUser({
      username: res.username ?? null,
      fullName: res.fullName ?? null,
      roleCode: res.roleCode ?? null,
      roleName: res.roleName ?? null,
      id: res.id ?? null,
      email: res.email ?? null,
      token: null
    });

    navigate('/main-app/dashboard');

  } catch (err: any) {
    console.error("LOGIN ERROR:", err);
    const msg = err.response?.data?.message;
    setError(msg || "Login failed. Check your username and password.");
    authdata?.setUser({
      username: null,
      fullName : null,
      roleCode : null,
      roleName: null,
      id: null,
      email: null,
      token: null
    }); 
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
              Enterprise Fund Workspace
            </span>
            <h1>Capital intelligence begins with trust.</h1>
            <p>
              Access a refined operations workspace built for subscriptions, redemptions,
              liquidity, reconciliations, and executive control across your fund ecosystem.
            </p>

            <div className="auth-metrics">
              <div className="auth-metric">
                <span className="auth-metric-value">24/7</span>
                <span className="auth-metric-label">Operations visibility</span>
              </div>
              <div className="auth-metric">
                <span className="auth-metric-value">Multi-Fund</span>
                <span className="auth-metric-label">Portfolio oversight</span>
              </div>
              <div className="auth-metric">
                <span className="auth-metric-value">Role-Aware</span>
                <span className="auth-metric-label">Secure access</span>
              </div>
            </div>

            <div className="auth-feature-grid">
              <div className="auth-feature-card">
                <span className="auth-feature-icon">
                  <HiOutlineChartBarSquare />
                </span>
                <div className="auth-feature-title">Executive-grade visibility</div>
                <div className="auth-feature-text">
                  Monitor capital activity, operational queues, and portfolio health from a
                  cleaner command surface.
                </div>
              </div>

              <div className="auth-feature-card">
                <span className="auth-feature-icon">
                  <HiOutlineShieldCheck />
                </span>
                <div className="auth-feature-title">Controlled and auditable</div>
                <div className="auth-feature-text">
                  Sign in to a workflow built around approvals, traceability, and disciplined
                  fund administration.
                </div>
              </div>
            </div>
          </div>

          <div className="auth-showcase-bottom">
            <div className="auth-trust-band">
              <span className="auth-trust-item">
                <HiOutlineLockClosed />
                Protected session architecture
              </span>
              <span className="auth-trust-item">
                <HiOutlineShieldCheck />
                Operational accountability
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
                  Secure Sign In
                </span>
                <h2 className="auth-title">Welcome back</h2>
                <p className="auth-subtitle">
                  Continue into your fund operations workspace with your assigned credentials.
                </p>
              </div>
              <span className="auth-chip">Investor-grade control</span>
            </div>

            <form className="auth-form">
              <div className="input-group">
                <label>Username</label>
                <input
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setusername(e.target.value)}
                />
              </div>

              <div className="input-group">
                <label>Password</label>
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div className="auth-inline-note">
                <HiOutlineShieldCheck />
                Your access is routed through role-aware workflows and secured fund permissions.
              </div>

              {error && <div className="error">{error}</div>}

              <div className="auth-actions">
                <button type="button" className="auth-btn" onClick={handleClick}>
                  Sign In
                  <HiArrowRight />
                </button>
              </div>

              <div className="auth-links">
                <span className="link-text" onClick={() => navigate("/auth/forgot-password")}>
                  Forgot password?
                </span>
                <span className="link-text" onClick={() => navigate("/auth/sign-up")}>
                  Don&apos;t have an account? Create one
                </span>
              </div>

              <div className="auth-footer-note">
                Need access for a new investment or operations team member? Create a profile and
                verify the registered email to activate onboarding.
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
