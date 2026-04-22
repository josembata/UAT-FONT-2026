import { useContext } from "react";
import { AuthContextProvider } from "../../../stores/authContext";
import TopNavBar from "../components/topNavBar";

export default function AboutPage() {
  const authContextValues = useContext(AuthContextProvider);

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
            Who We Are
          </div>

          <h1 style={heroTitle}>
            <span style={titleLine}>About</span>
            <span style={titleGradient}> Alpha Fund</span>
          </h1>
          <p style={heroSubtitle}>
            Powering modern investment experiences with speed, security, and
            transparency.
          </p>

          {/* Scroll Indicator */}
          <div style={scrollIndicator}>
            <span style={scrollText}>Discover More</span>
            <div style={scrollArrow}>↓</div>
          </div>
        </div>
      </section>

      {/* CONTENT */}
      <section style={contentSection}>
        <div style={container}>
          {/* Who We Are */}
          <div style={card}>
            <div style={cardIcon}>🏦</div>
            <h2 style={sectionTitle}>Who We Are</h2>
            <p style={text}>
              Alpha Fund is a modern fund management platform designed to simplify complex 
              financial operations. We help fund managers handle subscriptions, redemptions, 
              and investor records with ease, leveraging cutting-edge technology to deliver 
              exceptional results.
            </p>
          </div>

          {/* Our Mission */}
          <div style={card}>
            <div style={cardIcon}>🎯</div>
            <h2 style={sectionTitle}>Our Mission</h2>
            <p style={text}>
              Our mission is to deliver a seamless, secure, and scalable experience for both 
              investors and fund managers — enabling smarter financial decisions through reliable 
              technology and innovative solutions.
            </p>
          </div>

          {/* Why Choose Us */}
          <div style={card}>
            <div style={cardIcon}>⭐</div>
            <h2 style={sectionTitle}>Why Choose Us</h2>
            <ul style={list}>
              <li style={listItem}>⚡ Fast and efficient operations</li>
              <li style={listItem}>🔒 Secure and reliable system</li>
              <li style={listItem}>📊 Transparent financial tracking</li>
              <li style={listItem}>🌍 Scalable for growing businesses</li>
              <li style={listItem}>💡 24/7 Expert Support</li>
            </ul>
          </div>

          {/* Stats Section */}
          <div style={statsGrid}>
            <div style={statCard}>
              <div style={statNumber}>$500M+</div>
              <div style={statLabel}>Assets Managed</div>
            </div>
            <div style={statCard}>
              <div style={statNumber}>10k+</div>
              <div style={statLabel}>Active Investors</div>
            </div>
            <div style={statCard}>
              <div style={statNumber}>98%</div>
              <div style={statLabel}>Satisfaction Rate</div>
            </div>
            <div style={statCard}>
              <div style={statNumber}>24h</div>
              <div style={statLabel}>Approval Time</div>
            </div>
          </div>

          {/* Context Value Display */}
          <div style={contextBox}>
            <div style={contextIcon}>🔐</div>
            <div style={contextContent}>
              <div style={contextLabel}>Test Context Value</div>
              <div style={contextValue}>{authContextValues?.testingContextValue || "Connected"}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Add animations */}
      <style>{`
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
        
        @keyframes float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-10px);
          }
        }
        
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
        
        .premium-card {
          transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        
        .premium-card:hover {
          transform: translateY(-10px) scale(1.02);
          border-color: rgba(255,224,121,0.4);
          box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        }
        
        .stat-card-premium {
          transition: all 0.3s ease;
        }
        
        .stat-card-premium:hover {
          transform: translateY(-5px);
          background: rgba(255,224,121,0.1);
          border-color: rgba(255,224,121,0.3);
        }
        
        .scroll-indicator {
          animation: float 2s ease-in-out infinite;
        }
        
        .hero-content-premium {
          animation: fadeInUp 0.8s ease-out;
        }
      `}</style>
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
  background: "radial-gradient(circle at center, rgba(255,224,121,0.08), transparent 70%)",
};

/* HERO */
const heroSection: React.CSSProperties = {
  position: "relative",
  zIndex: 1,
  minHeight: "80vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "100px 20px 60px",
};

const heroContent: React.CSSProperties = {
  position: "relative",
  textAlign: "center",
  maxWidth: "900px",
  margin: "0 auto",
  animation: "fadeInUp 0.8s ease-out",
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

const scrollIndicator: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "10px",
  marginTop: "50px",
  cursor: "pointer",
  animation: "float 2s ease-in-out infinite",
};

const scrollText: React.CSSProperties = {
  color: "rgba(255,255,255,0.5)",
  fontSize: "12px",
  letterSpacing: "2px",
  textTransform: "uppercase",
};

const scrollArrow: React.CSSProperties = {
  color: "#FFE079",
  fontSize: "20px",
  fontWeight: "bold",
};

/* CONTENT */
const contentSection: React.CSSProperties = {
  position: "relative",
  zIndex: 1,
  padding: "60px 20px 100px",
};

const container: React.CSSProperties = {
  maxWidth: "1200px",
  margin: "0 auto",
  display: "flex",
  flexDirection: "column",
  gap: "30px",
};

const card: React.CSSProperties = {
  position: "relative",
  padding: "40px 35px",
  borderRadius: "20px",
  background: "rgba(255,255,255,0.03)",
  backdropFilter: "blur(10px)",
  border: "1px solid rgba(255,255,255,0.1)",
  transition: "all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
  cursor: "pointer",
};

const cardIcon: React.CSSProperties = {
  fontSize: "48px",
  marginBottom: "20px",
  display: "block",
};

const sectionTitle: React.CSSProperties = {
  fontSize: "26px",
  fontWeight: 700,
  marginBottom: "15px",
  color: "#FFFFFF",
  letterSpacing: "-0.01em",
  background: "linear-gradient(135deg, #FFFFFF, #FFE079)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
  backgroundClip: "text",
};

const text: React.CSSProperties = {
  color: "rgba(255,255,255,0.7)",
  fontSize: "16px",
  lineHeight: 1.8,
};

const list: React.CSSProperties = {
  paddingLeft: "0",
  listStyle: "none",
  margin: 0,
};

const listItem: React.CSSProperties = {
  color: "rgba(255,255,255,0.7)",
  fontSize: "16px",
  lineHeight: 2,
  padding: "8px 0",
  borderBottom: "1px solid rgba(255,255,255,0.05)",
};

/* Stats Grid */
const statsGrid: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: "20px",
  marginTop: "20px",
};

const statCard: React.CSSProperties = {
  textAlign: "center",
  padding: "30px 20px",
  background: "rgba(255,255,255,0.03)",
  borderRadius: "15px",
  border: "1px solid rgba(255,255,255,0.1)",
  transition: "all 0.3s ease",
  cursor: "pointer",
};

const statNumber: React.CSSProperties = {
  fontSize: "36px",
  fontWeight: 800,
  background: "linear-gradient(135deg, #FFE079, #FFB347)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
  backgroundClip: "text",
  marginBottom: "10px",
};

const statLabel: React.CSSProperties = {
  fontSize: "14px",
  color: "rgba(255,255,255,0.5)",
  textTransform: "uppercase",
  letterSpacing: "1px",
};

/* Context Box */
const contextBox: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "15px",
  marginTop: "20px",
  padding: "20px 25px",
  borderRadius: "15px",
  background: "linear-gradient(135deg, rgba(255,224,121,0.1), rgba(255,179,71,0.05))",
  border: "1px solid rgba(255,224,121,0.2)",
  backdropFilter: "blur(10px)",
};

const contextIcon: React.CSSProperties = {
  fontSize: "28px",
};

const contextContent: React.CSSProperties = {
  flex: 1,
};

const contextLabel: React.CSSProperties = {
  fontSize: "12px",
  color: "#FFE079",
  textTransform: "uppercase",
  letterSpacing: "1px",
  marginBottom: "5px",
};

const contextValue: React.CSSProperties = {
  fontSize: "16px",
  color: "rgba(255,255,255,0.9)",
  fontWeight: 600,
};

// Add hover effects with JavaScript
if (typeof window !== "undefined") {
  // Add hover class to cards
  setTimeout(() => {
    const cards = document.querySelectorAll("[style*='border-radius: 20px']");
    cards.forEach((card) => {
      if (card instanceof HTMLElement) {
        card.classList.add("premium-card");
      }
    });
    
    const statCards = document.querySelectorAll("[style*='border-radius: 15px']");
    statCards.forEach((card) => {
      if (card instanceof HTMLElement && card.innerHTML.includes("Assets Managed")) {
        card.classList.add("stat-card-premium");
      }
    });
  }, 100);
}