import { useLocation, useNavigate } from "react-router-dom";
import { HiArrowRight } from "react-icons/hi2";
import img from "/alphalogo.png";
import "./topNavBar.css";

const navItems = [
  { label: "Home", path: "/" },
  { label: "About", path: "/about" },
  { label: "Contacts", path: "/contacts" },
];

export default function TopNavBar() {
  const navigate = useNavigate();
  const location = useLocation();

  const isAuthRoute = location.pathname.startsWith("/auth") || location.pathname === "/login" || location.pathname === "/register";

  return (
    <header className="site-nav-shell">
      <nav className="site-nav">
        <button type="button" className="site-brand" onClick={() => navigate("/")}>
          <img src={img} alt="Alpha Fund" className="site-brand-logo" />
          <span className="site-brand-copy">
            <span className="site-brand-kicker">Alpha Fund</span>
            <span className="site-brand-sub">Institutional operations platform</span>
          </span>
        </button>

        <div className="site-nav-links">
          {navItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <button
                key={item.path}
                type="button"
                className={`site-nav-link${active ? " is-active" : ""}`}
                onClick={() => navigate(item.path)}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="site-nav-actions">
          {!isAuthRoute ? (
            <>
              <button type="button" className="site-nav-link" onClick={() => navigate("/auth/sign-in")}>
                Sign In
              </button>
              <button type="button" className="site-nav-cta" onClick={() => navigate("/auth/sign-up")}>
                Create Account
                <HiArrowRight />
              </button>
            </>
          ) : (
            <button type="button" className="site-nav-cta" onClick={() => navigate("/")}>
              Back Home
              <HiArrowRight />
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
