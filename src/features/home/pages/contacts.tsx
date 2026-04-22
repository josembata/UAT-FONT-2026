import TopNavBar from "../components/topNavBar";

export default function Contacts() {
  return (
    <div style={pageWrapper}>
      <TopNavBar />

      {/* Background Effect */}
      <div style={heroBackground}>
        <div style={heroGradientBg} />
        <div style={heroOverlay} />
      </div>

      {/* HERO */}
      <section style={heroSection}>
        <div style={heroContent}>
          {/* Badge */}
          <div style={heroBadge}>
            <span style={badgeDot}></span>
            We're Here 24/7
          </div>

          <h1 style={heroTitle}>
            <span style={titleLine}>Get in</span>
            <span style={titleGradient}> Touch</span>
          </h1>
          <p style={heroSubtitle}>
            We're here to help you. Reach out with any questions or feedback and
            we'll respond promptly.
          </p>
        </div>
      </section>

      {/* CONTACT INFO */}
      <section style={contentSection}>
        <div style={container}>
          <div style={card}>
            <div style={cardIcon}>📧</div>
            <h2 style={sectionTitle}>Email</h2>
            <p style={text}>support@alphafund.com</p>
            <div style={cardHoverEffect} />
          </div>

          <div style={card}>
            <div style={cardIcon}>📞</div>
            <h2 style={sectionTitle}>Phone</h2>
            <p style={text}>+1 (234) 567-8900</p>
            <div style={cardHoverEffect} />
          </div>

          <div style={card}>
            <div style={cardIcon}>📍</div>
            <h2 style={sectionTitle}>Address</h2>
            <p style={text}>123 Finance Street, New York, NY 10005, USA</p>
            <div style={cardHoverEffect} />
          </div>
        </div>

        {/* Additional Info */}
        <div style={additionalInfo}>
          <div style={infoCard}>
            <div style={infoIcon}>⏰</div>
            <div>
              <h3 style={infoTitle}>Business Hours</h3>
              <p style={infoText}>Mon-Fri: 9:00 AM - 6:00 PM EST</p>
            </div>
          </div>
          <div style={infoCard}>
            <div style={infoIcon}>🚀</div>
            <div>
              <h3 style={infoTitle}>Response Time</h3>
              <p style={infoText}>Within 24 hours on business days</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ================= STYLES ================= */

const pageWrapper: React.CSSProperties = {
  width: "100%",
  minHeight: "100vh",
  background: "#0A0A0A",
  position: "relative",
};

/* Hero Background Effects */
const heroBackground: React.CSSProperties = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100%",
  height: "100vh",
  zIndex: 0,
  overflow: "hidden",
};

const heroGradientBg: React.CSSProperties = {
  position: "absolute",
  width: "100%",
  height: "100%",
  background: "radial-gradient(circle at 30% 50%, #1a1a2e, #0A0A0A)",
};

const heroOverlay: React.CSSProperties = {
  position: "absolute",
  width: "100%",
  height: "100%",
  background: "radial-gradient(circle at center, rgba(255,224,121,0.05), transparent 70%)",
};

/* Hero Section */
const heroSection: React.CSSProperties = {
  position: "relative",
  zIndex: 1,
  minHeight: "70vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "100px 20px 60px",
};

const heroContent: React.CSSProperties = {
  textAlign: "center",
  maxWidth: "900px",
  margin: "0 auto",
};

const heroBadge: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  background: "rgba(255,255,255,0.05)",
  backdropFilter: "blur(10px)",
  padding: "8px 20px",
  borderRadius: "100px",
  marginBottom: "30px",
  color: "#FFE079",
  fontSize: "14px",
  fontWeight: 500,
  border: "1px solid rgba(255,224,121,0.2)",
};

const badgeDot: React.CSSProperties = {
  width: "8px",
  height: "8px",
  background: "#FFE079",
  borderRadius: "50%",
  display: "inline-block",
  animation: "pulse 2s infinite",
};

const heroTitle: React.CSSProperties = {
  fontSize: "clamp(50px, 8vw, 90px)",
  fontWeight: 800,
  lineHeight: 1.1,
  marginBottom: "25px",
};

const titleLine: React.CSSProperties = {
  display: "block",
  color: "#FFFFFF",
  textShadow: "0 2px 30px rgba(0,0,0,0.4)",
  letterSpacing: "-0.02em",
};

const titleGradient: React.CSSProperties = {
  display: "block",
  background: "linear-gradient(135deg, #FFE079 0%, #FFB347 50%, #FF8C00 100%)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
  backgroundClip: "text",
  textShadow: "0 2px 30px rgba(255,224,121,0.2)",
};

const heroSubtitle: React.CSSProperties = {
  color: "rgba(255,255,255,0.7)",
  fontSize: "clamp(16px, 2vw, 20px)",
  lineHeight: 1.6,
  maxWidth: "600px",
  margin: "0 auto",
  marginBottom: "40px",
};

/* Content Section */
const contentSection: React.CSSProperties = {
  position: "relative",
  zIndex: 1,
  padding: "40px 20px 100px",
};

const container: React.CSSProperties = {
  maxWidth: "1200px",
  margin: "0 auto",
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
  gap: "30px",
  marginBottom: "50px",
};

const card: React.CSSProperties = {
  position: "relative",
  padding: "40px 30px",
  borderRadius: "20px",
  background: "rgba(255,255,255,0.03)",
  backdropFilter: "blur(10px)",
  border: "1px solid rgba(255,255,255,0.1)",
  transition: "all 0.3s ease",
  textAlign: "center",
  cursor: "pointer",
  overflow: "hidden",
};

const cardIcon: React.CSSProperties = {
  fontSize: "48px",
  marginBottom: "20px",
};

const cardHoverEffect: React.CSSProperties = {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: "radial-gradient(circle at center, rgba(255,224,121,0.1), transparent)",
  opacity: 0,
  transition: "opacity 0.3s ease",
  pointerEvents: "none",
};

const sectionTitle: React.CSSProperties = {
  fontSize: "24px",
  fontWeight: 700,
  marginBottom: "15px",
  color: "#FFFFFF",
  letterSpacing: "-0.01em",
};

const text: React.CSSProperties = {
  color: "rgba(255,255,255,0.6)",
  fontSize: "16px",
  lineHeight: 1.6,
};

/* Additional Info */
const additionalInfo: React.CSSProperties = {
  maxWidth: "800px",
  margin: "0 auto",
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
  gap: "20px",
};

const infoCard: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "15px",
  padding: "20px 25px",
  background: "rgba(255,255,255,0.03)",
  borderRadius: "15px",
  border: "1px solid rgba(255,255,255,0.05)",
};

const infoIcon: React.CSSProperties = {
  fontSize: "32px",
};

const infoTitle: React.CSSProperties = {
  fontSize: "16px",
  fontWeight: 600,
  color: "#FFE079",
  marginBottom: "5px",
};

const infoText: React.CSSProperties = {
  fontSize: "14px",
  color: "rgba(255,255,255,0.5)",
};

/* CSS Keyframes - Add this to your global CSS or create a style tag */
const styleTag = document.createElement("style");
styleTag.textContent = `
  @keyframes pulse {
    0%, 100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.5;
      transform: scale(1.2);
    }
  }
  
  .card-hover:hover {
    transform: translateY(-10px);
    border-color: rgba(255,224,121,0.3);
  }
  
  .card-hover:hover .card-hover-effect {
    opacity: 1;
  }
`;

// Only add the style tag if it doesn't exist
if (!document.querySelector("#contacts-styles")) {
  styleTag.id = "contacts-styles";
  document.head.appendChild(styleTag);
}

// Add hover effects - you can add this to your component
// For better hover effects, add this to your component's useEffect
if (typeof window !== "undefined") {
  // This ensures the hover classes work
  const cards = document.querySelectorAll("[data-card]");
  cards.forEach((card) => {
    card.addEventListener("mouseenter", () => {
      card.classList.add("card-hover");
    });
    card.addEventListener("mouseleave", () => {
      card.classList.remove("card-hover");
    });
  });
}