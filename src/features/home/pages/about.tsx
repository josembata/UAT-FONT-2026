import { useContext } from "react";
import { HiOutlineBanknotes, HiOutlineChartBarSquare, HiOutlineShieldCheck } from "react-icons/hi2";
import TopNavBar from "../components/topNavBar";
import "./home.css";
import { AuthContextProvider } from "../../../stores/authContext";

export default function AboutPage() {
  const authContextValues = useContext(AuthContextProvider);

  return (
    <div className="public-root">
      <TopNavBar />

      <main className="public-shell">
        <section className="public-hero">
          <div className="public-hero-copy">
            <div className="public-badge">
              <span className="public-badge-dot" />
              About Alpha Fund
            </div>

            <h1 className="public-hero-title">
              Modern fund management with
              <span className="public-highlight">speed, security, and transparency.</span>
            </h1>

            <p className="public-hero-subtitle">
              Alpha Fund is built to simplify complex financial operations for fund managers and
              investors through a cleaner, more dependable digital experience.
            </p>
          </div>

          <div className="public-hero-visual">
            <div className="public-mini-card">
              <div className="public-mini-kicker">Who we are</div>
              <div className="public-mini-title">A platform for modern fund operations.</div>
              <div className="public-mini-text">
                We support subscriptions, redemptions, investor records, and operational oversight
                in one structured environment.
              </div>
            </div>

            <div className="public-mini-card">
              <div className="public-mini-kicker">What matters most</div>
              <div className="public-mini-title">Reliable tools for serious financial work.</div>
              <div className="public-mini-text">
                The focus is practical value, trust, and a smoother working experience for growing
                financial organizations.
              </div>
            </div>
          </div>
        </section>

        <section className="public-section">
          <div className="public-card-grid">
            <div className="public-glass-card">
              <div className="public-card-icon">
                <HiOutlineBanknotes />
              </div>
              <h2 className="public-card-title">Who We Are</h2>
              <p className="public-card-text">
                Alpha Fund is a modern fund management platform designed to simplify complex
                financial operations. We help fund managers handle subscriptions, redemptions, and
                investor records with ease, using technology to support more consistent execution.
              </p>
            </div>

            <div className="public-glass-card">
              <div className="public-card-icon">
                <HiOutlineShieldCheck />
              </div>
              <h2 className="public-card-title">Our Mission</h2>
              <p className="public-card-text">
                Our mission is to deliver a seamless, secure, and scalable experience for both
                investors and fund managers, enabling smarter financial decisions through reliable
                systems and thoughtful design.
              </p>
            </div>

            <div className="public-glass-card">
              <div className="public-card-icon">
                <HiOutlineChartBarSquare />
              </div>
              <h2 className="public-card-title">Why Choose Us</h2>
              <ul className="public-list">
                <li className="public-list-item">Fast and efficient operations</li>
                <li className="public-list-item">Secure and reliable system</li>
                <li className="public-list-item">Transparent financial tracking</li>
                <li className="public-list-item">Scalable for growing businesses</li>
                <li className="public-list-item">Responsive support when needed</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="public-section">
          <div className="public-section-heading">
            <div>
              <div className="public-section-kicker">At a glance</div>
              <h2 className="public-section-title">A stronger foundation for fund growth.</h2>
            </div>
          </div>

          <div className="public-stat-grid">
            <div className="public-stat-card">
              <span className="public-stat-value">$500M+</span>
              <span className="public-stat-label">Assets managed</span>
            </div>
            <div className="public-stat-card">
              <span className="public-stat-value">10k+</span>
              <span className="public-stat-label">Active investors</span>
            </div>
            <div className="public-stat-card">
              <span className="public-stat-value">98%</span>
              <span className="public-stat-label">Satisfaction rate</span>
            </div>
          </div>

          <div className="public-callout">
            <h3 className="public-callout-title">Connected platform context</h3>
            <p className="public-callout-text">
              {authContextValues?.testingContextValue || "Connected"}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
