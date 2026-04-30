import { useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { HiArrowPath, HiArrowRight, HiOutlineEnvelopeOpen, HiOutlineShieldCheck } from "react-icons/hi2";
import { RiSparklingLine } from "react-icons/ri";
import TopNavBar from "../../home/components/topNavBar";
import './auth.css';
import VeryEmailService from "../services/verifyEmail";
import resendCodeService from "../services/resendCode";
import { AuthContextProvider } from "../../../stores/authContext";
import LoadingSpinner from "../components/LoadingSpinner";
import { api } from "../../../config/api";

export default function VerifyEmailPage() {

  const authGlobal = useContext(AuthContextProvider);

  const navigate = useNavigate();
  const [code, setcode] = useState("");
  const [error, setError] = useState("");
  const [loading, isLoading] = useState(false);
  const [loadingVerify, isLoadingVerify] = useState(false);
  const [resendAttempts, setResendAttempts] = useState(true);
  const [cooldown, setCooldown] = useState<number | null>(null);
  const [verifyAttemptsLeft, setVerifyAttemptsLeft] = useState<number | null>(null);

  // Countdown timer effect
  useEffect(() => {
    if (cooldown === null) return;

    const timer = setInterval(() => {
      setCooldown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [cooldown]);

  const handleClick = async(e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setError("");

    if (!code) return setError("Verification code is required");
    if (!/^\d+$/.test(code)) return setError("code must be numbers only");

    try{
      isLoadingVerify(true);

      const formData = {
        email : authGlobal?.user?.email, 
        code
      }

      const res = await VeryEmailService({ formData });

      console.log("Verify Email RESPONSE:", res);

      // Success case - code was correct
      if(res.verifyAttemptsLeft !== undefined) {
        setVerifyAttemptsLeft(res.verifyAttemptsLeft);
      }

      let authenticatedUser = res;
      if (!authenticatedUser?.roleCode || !authenticatedUser?.username) {
        const meResponse = await api.get("/auth/me");
        authenticatedUser = meResponse.data;
      }

      authGlobal?.setUser({
        username: authenticatedUser?.username ?? null,
        fullName: authenticatedUser?.fullName ?? null,
        roleCode: authenticatedUser?.roleCode ?? null,
        roleName: authenticatedUser?.roleName ?? null,
        id: authenticatedUser?.id ?? null,
        email: authenticatedUser?.email ?? authGlobal?.user?.email ?? null,
        token: null,
      });

      // Dashboard routes investor users into InvestorPortal onboarding.
      navigate('/main-app/dashboard', { replace: true });

    } catch (err: any) {
      console.log("FULL ERROR:", err);
      
      const errorData = err.response?.data;
      console.log("BACKEND MESSAGE:", errorData);

      // Handle different error scenarios
      if (errorData?.code === "REGISTER_VERIFY_INVALID_CODE") {
        setError(errorData.message || "Invalid verification code");
        
        // Update attempts left if provided in error response
        if (errorData.verifyAttemptsLeft !== undefined) {
          setVerifyAttemptsLeft(errorData.verifyAttemptsLeft);
        }
      }
      else if (errorData?.code === "REGISTER_VERIFY_NO_ATTEMPTS") {
        alert("You have used all of your verification attempts, please repeat Signing Up");
        navigate('/auth/sign-up');
      }
      else if (errorData?.code === "REGISTER_VERIFY_EXPIRED") {
        alert(errorData.message || "Verification code has expired");
        setError("Code expired. Please request a new one.");
      }
      else if (errorData?.code === "REGISTER_VERIFY_COOLDOWN") {
        const message = errorData.message;
        setError(message);
        
        // Extract seconds from message if it contains cooldown info
        // You could add a verify-specific cooldown state if needed
      }
      else {
        // Generic error fallback
        setError(errorData?.message || "Verification failed. Please try again.");
      }
    }
    finally{
      isLoadingVerify(false);
    }

  };

  const handleResendCode = async(e: React.MouseEvent<HTMLButtonElement>) =>{
    e.preventDefault();
    setError("");

    try{
      isLoading(true)

      const formData = {
        email : authGlobal?.user?.email
      }

      const res = await resendCodeService({formData});

      console.log("RESEND CODE RESPONSE:", res);

      if(res.resendAttemptsLeft !== undefined) {
        setResendAttempts(res.resendAttemptsLeft > 0);
      }

      if(res.resendAttemptsLeft > 0){
        alert("Code has been sent to your email");
      }
      else{
        setResendAttempts(false);
        alert("You have used all of your resend attempts");
      }

    } catch (err: any) {
      console.log("FULL ERROR:", err);
      
      const errorData = err.response?.data;
      console.log("BACKEND MESSAGE:", errorData);

      if (errorData?.code === "REGISTER_RESEND_COOLDOWN") {
        const message = errorData.message;
        alert(message);
        
        // Extract seconds from message (e.g., "Please wait 10 seconds before resend")
        const secondsMatch = message.match(/\d+/);
        const seconds = secondsMatch ? parseInt(secondsMatch[0]) : 60;
        setCooldown(seconds);
      }
      else if (errorData?.code === "REGISTER_PENDING_NOT_FOUND") {
        alert(errorData.message);
      } 
      else {
        setError(errorData?.message || "Failed to resend code");
      }
    }
    finally{
      isLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <TopNavBar />

      <div className="auth-shell">
        <section className="auth-showcase">
          <div className="auth-showcase-top">
            <span className="auth-badge">
              <RiSparklingLine />
              Activation Checkpoint
            </span>
            <h1>Verify once. Enter a stronger platform.</h1>
            <p>
              Confirm the code delivered to your email to activate access and continue into the
              investor and fund operations workspace.
            </p>

            <div className="auth-metrics">
              <div className="auth-metric">
                <span className="auth-metric-value">Email</span>
                <span className="auth-metric-label">Identity anchor</span>
              </div>
              <div className="auth-metric">
                <span className="auth-metric-value">Timed</span>
                <span className="auth-metric-label">Code control</span>
              </div>
              <div className="auth-metric">
                <span className="auth-metric-value">Safe</span>
                <span className="auth-metric-label">Activation path</span>
              </div>
            </div>

            <div className="auth-trust-band">
              <span className="auth-trust-item">
                <HiOutlineEnvelopeOpen />
                Verification code sent to registered email
              </span>
              <span className="auth-trust-item">
                <HiOutlineShieldCheck />
                Attempt-aware validation
              </span>
            </div>
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-card">
            <div className="auth-card-head">
              <div>
                <span className="auth-kicker">
                  <HiOutlineEnvelopeOpen />
                  Email Verification
                </span>
                <h2 className="auth-title">Verify your email</h2>
                <p className="auth-subtitle">
                  Enter the numeric code sent to <strong>{authGlobal?.user?.email ?? "your registered email"}</strong> to complete activation.
                </p>
              </div>
              <span className="auth-chip">Final activation step</span>
            </div>

            <form className="auth-form">
              <div className="input-group">
                <label>Verification Code</label>
                <input 
                  type="text" 
                  placeholder="Enter code" 
                  value={code} 
                  onChange={e => setcode(e.target.value)} 
                />
              </div>

              <div className="auth-inline-note">
                <HiOutlineShieldCheck />
                Verification protects activation and ensures access lands in the correct workspace.
              </div>

              {error && <div className="error">{error}</div>}
              
              {verifyAttemptsLeft !== null && verifyAttemptsLeft > 0 && (
                <div className="attempts-info">
                  Attempts remaining: {verifyAttemptsLeft}
                </div>
              )}

              <div className="auth-actions">
                <button 
                  type="button" 
                  className="auth-btn" 
                  onClick={handleClick}
                  disabled={loadingVerify || loading}
                >
                  {loadingVerify ? <LoadingSpinner/> : <><span>Verify Email</span><HiArrowRight /></>}
                </button>
                
                {resendAttempts && (
                  <button 
                    type="button" 
                    className="auth-btn auth-btn-secondary" 
                    onClick={handleResendCode}
                    disabled={loading || loadingVerify || cooldown !== null}
                  >
                    {loading ? (
                      <LoadingSpinner/>
                    ) : cooldown ? (
                      `Wait ${cooldown}s`
                    ) : (
                      <><span>Resend Code</span><HiArrowPath /></>
                    )}
                  </button>
                )}
              </div>

              <div className="auth-links">
                <span className="link-text" onClick={() => navigate("/auth/sign-in")}>
                  Back to Sign In
                </span>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
