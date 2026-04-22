import { useState } from "react";
import { useNavigate } from "react-router-dom";
import TopNavBar from "../../home/components/topNavBar";

export default function VerifyEmailPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();

    setError("");

    // validation
    if (!email) {
      setError("Email is required");
      return;
    }

    if (!token) {
      setError("Verification code is required");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Invalid email format");
      return;
    }

    if (!/^\d+$/.test(token)) {
      setError("Token must be numbers only");
      return;
    }

    // ✅ proceed with API call
    console.log({ email, token });

    // navigate("/dashboard");
  };

  return (
    <div
      style={{
        minWidth: "100vw",
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        flexDirection: "column",
        gap: "70px",
        padding: "0px 0px 50px 0px",
      }}
    >
      <TopNavBar />

      <div>
        <div
          className="pColor"
          style={{
            fontSize: "40px",
            fontWeight: 900,
            textAlign: "center",
            padding: "10px 0px",
            letterSpacing: "1px",
            textTransform: "capitalize",
          }}
        >
          Verify Email
        </div>

        <form
          style={{
            padding: "50px 30px",
            display: "flex",
            gap: "20px",
            flexDirection: "column",
            borderRadius: "10px",
            width: "90vw",
            maxWidth: "400px",
          }}
          className="lBorder"
        >
          {/* Email */}
          <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
            <label className="label">Email</label>
            <input
              type="email"
              placeholder="email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: "100%",
                borderRadius: "5px",
                padding: "10px",
                fontSize: "15px",
              }}
              className="lBorder"
            />
          </div>

          {/* Token */}
          <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
            <label className="label">Verification Code</label>
            <input
              type="text"
              placeholder="Enter code"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              style={{
                width: "100%",
                borderRadius: "5px",
                padding: "10px",
                fontSize: "15px",
              }}
              className="lBorder"
            />
          </div>

          {/* Error */}
          {error && <div style={{ color: "red" }}>{error}</div>}

          {/* Button */}
          <button
            type="button"
            onClick={handleClick}
            style={{
              padding: "10px 13px",
              width: "100%",
              borderRadius: "5px",
              border: "none",
              fontWeight: 600,
              fontSize: "16px",
              cursor: "pointer",
              letterSpacing: "1.5px",
            }}
            className="pbColor lColor1"
          >
            Verify Email
          </button>

          {/* Back to Sign In */}
          <span
            onClick={() => navigate("/auth/sign-in")}
            className="pColor"
            style={{
              fontSize: "15px",
              fontWeight: 500,
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            Back to Sign In
          </span>
        </form>
      </div>
    </div>
  );
}