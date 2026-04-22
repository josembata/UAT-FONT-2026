import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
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