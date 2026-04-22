import { HiBars3 } from "react-icons/hi2";
import { useNavigate, useLocation } from "react-router-dom";
import img from "/alphalogo.png";

export default function TopNavBar() {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav style={navStyle} className="pbColor">
      {/* logo */}
      <div
        className="lColor1"
        style={{
          ...logo,
        }}
      >
        <img src={img} alt="Alpha Logo" style={{ height: "40px" }} />
      </div>

      {/* mobile icon */}
      <div
        className="lColor1 topNavBarMenuIcon"
        style={{
          fontSize: "22px",
          cursor: "pointer",
          transition: "0.3s",
        }}
      >
        <HiBars3 />
      </div>

      {/* links */}
      <div style={navLinks} className="topNavBarLinksDiv">
        <NavItem
          label="Home"
          active={isActive("/")}
          onClick={() => navigate("/")}
        />
        <NavItem
          label="About"
          active={isActive("/about")}
          onClick={() => navigate("/about")}
        />
        <NavItem
          label="Contacts"
          active={isActive("/contacts")}
          onClick={() => navigate("/contacts")}
        />

        {/* CTA */}
        <span
          onClick={() => navigate("/auth/sign-in")}
          style={ctaStyle}
          className="pColor"
        >
          Sign In
        </span>
      </div>
    </nav>
  );
}

/* ================= NAV ITEM ================= */

function NavItem({
  label,
  onClick,
  active,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <span
      onClick={onClick}
      style={{
        cursor: "pointer",
        padding: "6px 14px",
        borderRadius: "6px",
        fontWeight: 600,
        letterSpacing: "1px",
        transition: "all 0.25s ease",

        color: active ? "#FFE079" : "white",
        background: active ? "rgba(255, 224, 121, 0.1)" : "transparent",
        borderBottom: active ? "2px solid #FFE079" : "2px solid transparent",

        textShadow: active
          ? "0 2px 15px rgba(255,224,121,0.4)"
          : "0 2px 10px rgba(0,0,0,0.5)",
      }}
      onMouseEnter={(e) => {
        if (!active) {
          e.currentTarget.style.color = "#FFE079";
          e.currentTarget.style.transform = "translateY(-2px)";
        }
      }}
      onMouseLeave={(e) => {
        if (!active) {
          e.currentTarget.style.color = "white";
          e.currentTarget.style.transform = "translateY(0)";
        }
      }}
    >
      {label}
    </span>
  );
}

/* ================= STYLES ================= */

const navStyle: React.CSSProperties = {
  padding: "15px 30px",
  display: "flex",
  flexWrap: "wrap",
  width: "100%",
  justifyContent: "space-between",
  alignItems: "center",
  position: "relative",
  top: 0,
  left: 0,
  zIndex: 1000,

/* YOUR BLUE GLASS */
  backdropFilter: "blur(10px)",

  borderBottom: "1px solid rgba(255,255,255,0.1)",

  boxShadow: "0 8px 30px rgba(0,0,0,0.3)",
};

const navLinks: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "30px",
  alignItems: "center",
};

const logo: React.CSSProperties = {
  fontSize: "18px",
  fontWeight: 800,
  letterSpacing: "2px",

  /* subtle glow */
  textShadow: "0 2px 15px rgba(0,0,0,0.6)",
};

const ctaStyle: React.CSSProperties = {
  cursor: "pointer",
  borderRadius: "8px",
  padding: "8px 18px",
  fontWeight: 800,
  letterSpacing: "1px",

  background: "#FFE079",

  boxShadow: "0 5px 20px rgba(255,224,121,0.4)",
  transition: "all 0.3s ease",
};