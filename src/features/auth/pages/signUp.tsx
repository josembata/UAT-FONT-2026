import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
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

      <div className="auth-wrapper">
        <h1 className="auth-title">Create Account</h1>

        <form className="auth-form">
          <div className="input-group">
            <label>Username</label>
            <input type="text" placeholder="Enter username" value={username} onChange={e => setUsername(e.target.value)} />
          </div>

          <div className="input-group">
            <label>Full Name</label>
            <input type="text" placeholder="Enter full name" value={fullname} onChange={e => setFullname(e.target.value)} />
          </div>

          <div className="input-group">
            <label>Email</label>
            <input type="email" placeholder="email@example.com" value={email} onChange={e => setEmail(e.target.value)} />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input type="password" placeholder="********" value={password} onChange={e => setPassword(e.target.value)} />
          </div>

          <div className="input-group">
            <label>Confirm Password</label>
            <input type="password" placeholder="********" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
          </div>

          {error && <div className="error">{error}</div>}

          <button type="button" className="auth-btn" onClick={handleClick}>
            {
              loading ? <LoadingSpinner/> : "Sign Up"
            }
          </button>

          <span className="link-text" onClick={() => navigate("/auth/sign-in")}>
            Already have an account? Sign In
          </span>
        </form>
      </div>
    </div>
  );
}