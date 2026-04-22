import { useState } from "react";
import { useNavigate } from "react-router-dom";
import TopNavBar from "../../home/components/topNavBar";

export default function SignUpPage() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [focusedField, setFocusedField] = useState("");

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!username) {
      setError("Username is required");
      return;
    }
    if (!fullname) {
      setError("Full name is required");
      return;
    }
    if (!email) {
      setError("Email is required");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Invalid email format");
      return;
    }
    if (!password) {
      setError("Password is required");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    // ✅ Proceed with API call
    console.log({ username, fullname, email, password });
    // navigate("/dashboard");
  };

  // Internal CSS animations
  const styles = `
    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(30px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    
    @keyframes slideInLeft {
      from {
        opacity: 0;
        transform: translateX(-30px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }
    
    @keyframes slideInRight {
      from {
        opacity: 0;
        transform: translateX(30px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }
    
    @keyframes scaleIn {
      from {
        opacity: 0;
        transform: scale(0.9);
      }
      to {
        opacity: 1;
        transform: scale(1);
      }
    }
    
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
      20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
    
    @keyframes pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.05); }
    }
    
    @keyframes gradientShift {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
    
    @keyframes float {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-10px); }
    }
    
    @keyframes shimmer {
      0% { background-position: -1000px 0; }
      100% { background-position: 1000px 0; }
    }
    
    .signup-container {
      animation: fadeInUp 0.8s ease-out;
    }
    
    .signup-title {
      animation: scaleIn 0.6s ease-out;
    }
    
    .signup-form {
      animation: fadeInUp 0.8s ease-out 0.2s both;
      transition: all 0.3s ease;
    }
    
    .signup-form:hover {
      box-shadow: 0 20px 60px rgba(33, 31, 85, 0.15);
      transform: translateY(-5px);
    }
    
    .input-group {
      animation: slideInLeft 0.6s ease-out;
      animation-fill-mode: both;
    }
    
    .input-group:nth-child(1) { animation-delay: 0.1s; }
    .input-group:nth-child(2) { animation-delay: 0.2s; animation-name: slideInRight; }
    .input-group:nth-child(3) { animation-delay: 0.3s; animation-name: slideInLeft; }
    .input-group:nth-child(4) { animation-delay: 0.4s; animation-name: slideInRight; }
    .input-group:nth-child(5) { animation-delay: 0.5s; animation-name: slideInLeft; }
    
    .signup-input {
      transition: all 0.3s ease;
    }
    
    .signup-input:focus {
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(255, 224, 121, 0.2);
      border-color: #FFE079 !important;
    }
    
    .signup-input:hover {
      border-color: #211F55 !important;
    }
    
    .signup-button {
      animation: scaleIn 0.6s ease-out 0.6s both;
      transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
      position: relative;
      overflow: hidden;
    }
    
    .signup-button::before {
      content: '';
      position: absolute;
      top: 0;
      left: -100%;
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
      transition: left 0.5s;
    }
    
    .signup-button:hover::before {
      left: 100%;
    }
    
    .signup-button:hover {
      transform: translateY(-3px);
      box-shadow: 0 10px 25px rgba(33, 31, 85, 0.3);
      background: linear-gradient(135deg, #2D2A6E, #211F55);
    }
    
    .signup-button:active {
      transform: translateY(-1px);
    }
    
    .signin-link {
      animation: fadeInUp 0.6s ease-out 0.7s both;
      transition: all 0.3s ease;
      position: relative;
    }
    
    .signin-link::after {
      content: '';
      position: absolute;
      bottom: -2px;
      left: 50%;
      width: 0;
      height: 2px;
      background: #211F55;
      transition: all 0.3s ease;
      transform: translateX(-50%);
    }
    
    .signin-link:hover::after {
      width: 100%;
    }
    
    .signin-link:hover {
      transform: translateX(5px);
    }
    
    .error-message {
      animation: shake 0.5s ease-out;
    }
    
    .floating-label {
      position: relative;
    }
    
    .floating-label label {
      transition: all 0.3s ease;
    }
    
    .background-decoration {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: -1;
      overflow: hidden;
    }
    
    .decoration-circle {
      position: absolute;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255, 224, 121, 0.1), transparent 70%);
      animation: float 6s ease-in-out infinite;
    }
    
    .decoration-circle-1 {
      width: 300px;
      height: 300px;
      top: 10%;
      right: 5%;
      animation-delay: 0s;
    }
    
    .decoration-circle-2 {
      width: 400px;
      height: 400px;
      bottom: 10%;
      left: 5%;
      animation-delay: 2s;
    }
    
    .decoration-circle-3 {
      width: 200px;
      height: 200px;
      top: 50%;
      left: 15%;
      animation-delay: 4s;
      background: radial-gradient(circle, rgba(33, 31, 85, 0.08), transparent 70%);
    }
    
    .password-strength {
      height: 4px;
      background: #e0e0e0;
      border-radius: 2px;
      margin-top: 5px;
      overflow: hidden;
    }
    
    .password-strength-bar {
      height: 100%;
      width: 0%;
      transition: all 0.3s ease;
      border-radius: 2px;
    }
    
    .strength-weak { width: 33%; background: #ff4444; }
    .strength-medium { width: 66%; background: #ffa500; }
    .strength-strong { width: 100%; background: #00C851; }
    
    .input-icon {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      opacity: 0.5;
      transition: opacity 0.3s;
    }
    
    .input-wrapper:focus-within .input-icon {
      opacity: 1;
    }
  `;

  // Password strength calculator
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { width: '0%', className: '' };
    const hasLetters = /[a-zA-Z]/.test(pwd);
    const hasNumbers = /\d/.test(pwd);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(pwd);
    const isLong = pwd.length >= 8;
    
    if (isLong && hasLetters && hasNumbers && hasSpecial) {
      return { width: '100%', className: 'strength-strong' };
    } else if (isLong && ((hasLetters && hasNumbers) || (hasLetters && hasSpecial) || (hasNumbers && hasSpecial))) {
      return { width: '66%', className: 'strength-medium' };
    } else if (pwd.length >= 6) {
      return { width: '33%', className: 'strength-weak' };
    }
    return { width: '15%', className: 'strength-weak' };
  };

  const passwordStrength = getPasswordStrength(password);

  return (
    <>
      <style>{styles}</style>
      
      {/* Background Decorations */}
      <div className="background-decoration">
        <div className="decoration-circle decoration-circle-1"></div>
        <div className="decoration-circle decoration-circle-2"></div>
        <div className="decoration-circle decoration-circle-3"></div>
      </div>

      <div
        style={{
          minWidth: "100vw",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          flexDirection: "column",
          gap: "0px",
          padding: '0px 0px 50px 0px',
          position: 'relative',
        }}
        className="signup-container"
      >
        <TopNavBar />

        <div style={{
          padding: '20px',
          position: 'relative',
          zIndex: 1,
        }}>
          <div
            className="pColor signup-title"
            style={{
              fontSize: "clamp(32px, 8vw, 48px)",
              fontWeight: 900,
              textAlign: "center",
              padding: "10px 0px 30px 0px",
              letterSpacing: "1px",
              textTransform: "capitalize",
              lineHeight: '1.2',
              background: "linear-gradient(135deg, #211F55 0%, #3D3A8C 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              position: 'relative',
            }}
          >
            <span style={{
              position: 'relative',
            }}>
              Create Account
              <span style={{
                position: 'absolute',
                bottom: '-10px',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '60px',
                height: '4px',
                background: 'linear-gradient(90deg, #FFE079, #FFB347)',
                borderRadius: '2px',
              }}></span>
            </span>
          </div>

          <form
            style={{
              padding: "50px 40px",
              display: "flex",
              gap: "20px",
              flexWrap: 'wrap',
              borderRadius: "20px",
              width: "100%",
              minWidth: '200px',
              maxWidth: "650px",
              background: "rgba(255, 255, 255, 0.95)",
              backdropFilter: "blur(10px)",
              position: 'relative',
            }}
            className="lBorder signup-form"
          >
            {/* Username */}
            <div style={{ 
              display: "flex", 
              flexDirection: "column", 
              gap: "8px",
              width: '100%',
            }}
            className="input-group"
          >
            <label className="label pColor" style={{
              fontWeight: 700,
              fontSize: '14px',
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
            }}>
              Username
            </label>
            <div style={{ position: 'relative' }} className="input-wrapper">
              <input
                type="text"
                placeholder="Choose a unique username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onFocus={() => setFocusedField('username')}
                onBlur={() => setFocusedField('')}
                style={{
                  width: "100%",
                  borderRadius: "12px",
                  padding: "14px 16px",
                  fontSize: "15px",
                  border: focusedField === 'username' ? '2px solid #FFE079' : '2px solid transparent',
                  outline: 'none',
                  background: '#f8f9fa',
                  transition: 'all 0.3s',
                }}
                className="lBorder signup-input"
              />
              <span className="input-icon" style={{ color: '#211F55' }}>👤</span>
            </div>
          </div>

            {/* Full Name */}
            <div style={{ 
              display: "flex", 
              flexDirection: "column", 
              gap: "8px",
              width: '100%',
            }}
            className="input-group"
          >
            <label className="label pColor" style={{
              fontWeight: 700,
              fontSize: '14px',
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
            }}>
              Full Name
            </label>
            <div style={{ position: 'relative' }} className="input-wrapper">
              <input
                type="text"
                placeholder="Enter your full name"
                value={fullname}
                onChange={(e) => setFullname(e.target.value)}
                onFocus={() => setFocusedField('fullname')}
                onBlur={() => setFocusedField('')}
                style={{
                  width: "100%",
                  borderRadius: "12px",
                  padding: "14px 16px",
                  fontSize: "15px",
                  border: focusedField === 'fullname' ? '2px solid #FFE079' : '2px solid transparent',
                  outline: 'none',
                  background: '#f8f9fa',
                  transition: 'all 0.3s',
                }}
                className="lBorder signup-input"
              />
              <span className="input-icon" style={{ color: '#211F55' }}>📝</span>
            </div>
          </div>

            {/* Email */}
            <div style={{ 
              display: "flex", 
              flexDirection: "column", 
              gap: "8px",
              width: '100%',
            }}
            className="input-group"
          >
            <label className="label pColor" style={{
              fontWeight: 700,
              fontSize: '14px',
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
            }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }} className="input-wrapper">
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField('')}
                style={{
                  width: "100%",
                  borderRadius: "12px",
                  padding: "14px 16px",
                  fontSize: "15px",
                  border: focusedField === 'email' ? '2px solid #FFE079' : '2px solid transparent',
                  outline: 'none',
                  background: '#f8f9fa',
                  transition: 'all 0.3s',
                }}
                className="lBorder signup-input"
              />
              <span className="input-icon" style={{ color: '#211F55' }}>📧</span>
            </div>
          </div>

            {/* Password */}
            <div style={{ 
              display: "flex", 
              flexDirection: "column", 
              gap: "8px",
              width: '100%',
            }}
            className="input-group"
          >
            <label className="label pColor" style={{
              fontWeight: 700,
              fontSize: '14px',
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
            }}>
              Password
            </label>
            <div style={{ position: 'relative' }} className="input-wrapper">
              <input
                type="password"
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField('')}
                style={{
                  width: "100%",
                  borderRadius: "12px",
                  padding: "14px 16px",
                  fontSize: "15px",
                  border: focusedField === 'password' ? '2px solid #FFE079' : '2px solid transparent',
                  outline: 'none',
                  background: '#f8f9fa',
                  transition: 'all 0.3s',
                }}
                className="lBorder signup-input"
              />
              <span className="input-icon" style={{ color: '#211F55' }}>🔒</span>
            </div>
            {password && (
              <div className="password-strength">
                <div 
                  className={`password-strength-bar ${passwordStrength.className}`}
                  style={{ width: passwordStrength.width }}
                ></div>
              </div>
            )}
          </div>

            {/* Confirm Password */}
            <div style={{ 
              display: "flex", 
              flexDirection: "column", 
              gap: "8px",
              width: '100%',
            }}
            className="input-group"
          >
            <label className="label pColor" style={{
              fontWeight: 700,
              fontSize: '14px',
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
            }}>
              Confirm Password
            </label>
            <div style={{ position: 'relative' }} className="input-wrapper">
              <input
                type="password"
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onFocus={() => setFocusedField('confirm')}
                onBlur={() => setFocusedField('')}
                style={{
                  width: "100%",
                  borderRadius: "12px",
                  padding: "14px 16px",
                  fontSize: "15px",
                  border: focusedField === 'confirm' ? '2px solid #FFE079' : '2px solid transparent',
                  outline: 'none',
                  background: '#f8f9fa',
                  transition: 'all 0.3s',
                }}
                className="lBorder signup-input"
              />
              <span className="input-icon" style={{ color: '#211F55' }}>
                {password && confirmPassword && password === confirmPassword ? '✅' : '🔐'}
              </span>
            </div>
          </div>

            {/* Error Message */}
            {error && (
              <div 
                className="error-message"
                style={{ 
                  color: "#ff4444", 
                  fontSize: "14px",
                  fontWeight: 600,
                  width: "100%",
                  padding: "10px",
                  background: "rgba(255, 68, 68, 0.1)",
                  borderRadius: "8px",
                  border: "1px solid rgba(255, 68, 68, 0.3)",
                  textAlign: "center",
                }}
              >
                ⚠️ {error}
              </div>
            )}

            {/* Sign Up Button */}
            <button
              type="button"
              onClick={handleClick}
              style={{
                padding: "16px 20px",
                width: "100%",
                borderRadius: "12px",
                border: "none",
                fontWeight: 700,
                fontSize: "16px",
                cursor: "pointer",
                letterSpacing: "2px",
                textTransform: "uppercase",
                marginTop: "10px",
              }}
              className="pbColor lColor1 signup-button"
            >
              Create Account 🚀
            </button>

            {/* Sign In Link */}
            <span
              onClick={() => navigate("/auth/sign-in")}
              className="pColor signin-link"
              style={{
                fontSize: "15px",
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "center",
                width: "100%",
                padding: "10px",
                display: "inline-block",
              }}
            >
              Already have an account? <span style={{ 
                borderBottom: '2px solid #FFE079',
                paddingBottom: '2px'
              }}>Sign In</span> →
            </span>
          </form>
        </div>
      </div>
    </>
  );
}