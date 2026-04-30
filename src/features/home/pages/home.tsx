import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { HiArrowRight, HiOutlineBanknotes, HiOutlineChartBarSquare, HiOutlineShieldCheck, HiOutlineUserGroup } from "react-icons/hi2";
import TopNavBar from "../components/topNavBar";
import image from "/image.jpg";
import "./home.css";

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="public-root">
      <TopNavBar />

      <main className="public-shell">
        <section className="public-hero">
          <div className="public-hero-copy">
            <div className="public-badge">
              <span className="public-badge-dot" />
              Premium fund administration platform
            </div>

            <h1 className="public-hero-title">
              Fund operations that feel
              <span className="public-highlight">institutional, controlled, and modern.</span>
            </h1>

            <p className="public-hero-subtitle">
              Alpha Fund brings subscriptions, redemptions, allocations, approvals, liquidity,
              and investor servicing into one sharper operating environment for professional fund
              teams.
            </p>

            <div className="public-actions">
              <button className="public-btn-primary" onClick={() => navigate("/auth/sign-up")}>
                Open Your Account
                <HiArrowRight />
              </button>
              <button className="public-btn-secondary" onClick={() => navigate("/about")}>
                Explore The Platform
              </button>
            </div>

            <div className="public-stat-grid">
              <Stat value="Multi-Desk" label="Operations coverage" />
              <Stat value="24/7" label="Visibility standard" />
              <Stat value="Role-Aware" label="Controlled access" />
            </div>
          </div>

          <div className="public-hero-visual">
            <div className="public-visual-card">
              <img src={image} alt="Fund operations workspace" className="public-visual-image" />
              <div className="public-visual-overlay" />
              <div className="public-visual-copy">
                <div className="public-visual-kicker">Executive command surface</div>
                <div className="public-visual-title">Sharper control across capital, investors, and liquidity.</div>
              </div>
            </div>

            <div className="public-mini-grid">
              <div className="public-mini-card">
                <div className="public-mini-kicker">Investor servicing</div>
                <div className="public-mini-title">From onboarding to holdings</div>
                <div className="public-mini-text">
                  Deliver a more polished experience across investor records, account setup, and ongoing interactions.
                </div>
              </div>

              <div className="public-mini-card">
                <div className="public-mini-kicker">Treasury discipline</div>
                <div className="public-mini-title">Liquidity with clarity</div>
                <div className="public-mini-text">
                  Keep cash position, allocation intent, and capital events visible in one premium workspace.
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="public-section">
          <div className="public-section-heading">
            <div>
              <div className="public-section-kicker">What makes it stronger</div>
              <h2 className="public-section-title">Built for real fund workflows, not generic admin screens.</h2>
              <p className="public-section-subtitle">
                Every surface is designed to help operations, finance, and servicing teams move through daily fund work with more confidence and less friction.
              </p>
            </div>
          </div>

          <div className="public-card-grid">
            <FeatureCard
              icon={<HiOutlineChartBarSquare />}
              title="Operational visibility"
              text="Monitor capital movements, approvals, and allocation outcomes through a cleaner institutional-grade interface."
            />
            <FeatureCard
              icon={<HiOutlineShieldCheck />}
              title="Controlled governance"
              text="Keep decisioning disciplined with role-aware workflows and stronger traceability across transaction lifecycles."
            />
            <FeatureCard
              icon={<HiOutlineBanknotes />}
              title="Liquidity and execution"
              text="Connect treasury, subscriptions, redemptions, and portfolio activity inside a more comprehensive operating model."
            />
          </div>
        </section>

        <section className="public-section">
          <div className="public-section-heading">
            <div>
              <div className="public-section-kicker">Who it serves</div>
              <h2 className="public-section-title">A polished platform for the people who run the fund engine.</h2>
            </div>
          </div>

          <div className="public-feature-grid">
            <div className="public-glass-card">
              <div className="public-card-icon">
                <HiOutlineUserGroup />
              </div>
              <h3 className="public-card-title">Investor and servicing teams</h3>
              <p className="public-card-text">
                Create a stronger front-door experience for account opening, communication, documentation, and ongoing servicing operations.
              </p>
            </div>

            <div className="public-glass-card">
              <div className="public-card-icon">
                <HiOutlineBanknotes />
              </div>
              <h3 className="public-card-title">Operations and finance teams</h3>
              <p className="public-card-text">
                Work across subscriptions, payments, journal flows, approvals, and treasury views in one consistent environment.
              </p>
            </div>
          </div>

          <div className="public-callout">
            <h3 className="public-callout-title">Designed to impress, but built to work.</h3>
            <p className="public-callout-text">
              Alpha Fund is not just aiming for visual polish. It is structured to support the rigor, confidence, and attention that modern fund teams expect from serious software.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="public-stat-card">
      <span className="public-stat-value">{value}</span>
      <span className="public-stat-label">{label}</span>
    </div>
  );
}

function FeatureCard({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="public-glass-card">
      <div className="public-card-icon">{icon}</div>
      <h3 className="public-card-title">{title}</h3>
      <p className="public-card-text">{text}</p>
    </div>
  );
}
