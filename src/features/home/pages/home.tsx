import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import TopNavBar from "../components/topNavBar";
import image from "/image.jpg";
import "./home.css";

export default function HomePage() {
  const navigate = useNavigate();
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const { innerWidth, innerHeight } = window;

      const x = (e.clientX / innerWidth - 0.5) * 2;
      const y = (e.clientY / innerHeight - 0.5) * 2;

      setMousePosition({ x, y });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div className="home-root">
      <TopNavBar />

      {/* Background */}
      <div className="hero-background">
        <img
          src={image}
          alt="Hero"
          className="hero-image"
          style={{
            transform: `translate(${mousePosition.x * 20}px, ${
              mousePosition.y * 20
            }px) scale(1.1)`,
          }}
        />
        <div className="hero-overlay" />
      </div>

      {/* Content */}
      <section className="hero-content">
        <div className="hero-container">
          {/* Badge */}
          <div className="hero-badge">
            <span className="badge-dot"></span>
            Trusted by 10,000+ Businesses
          </div>

          {/* Title */}
          <h1 className="hero-title">
            <span className="title-line">Empower Your</span>
            <span className="title-gradient">Financial Future</span>
          </h1>

          {/* Subtitle */}
          <p className="hero-subtitle">
            Fast, flexible funding solutions tailored to your unique needs.
            Get approved in 24 hours with competitive rates.
          </p>

          {/* Buttons */}
          <div className="hero-cta">
            <button
              className="cta-primary"
              onClick={() => navigate("/auth/sign-up")}
            >
              Get Started
            </button>

            <button className="cta-secondary">Watch Demo</button>
          </div>

          {/* Stats */}
          <div className="hero-stats">
            <Stat value="$500M+" label="Funded" />
            <div className="stat-divider"></div>
            <Stat value="24h" label="Approval Time" />
            <div className="stat-divider"></div>
            <Stat value="98%" label="Satisfaction" />
          </div>
        </div>
      </section>
    </div>
  );
}

/* ================= SMALL COMPONENT ================= */

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="stat-item">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}