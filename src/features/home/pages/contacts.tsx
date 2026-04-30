import { HiOutlineClock, HiOutlineEnvelope, HiOutlineMapPin, HiOutlinePhone } from "react-icons/hi2";
import TopNavBar from "../components/topNavBar";
import "./home.css";

export default function Contacts() {
  return (
    <div className="public-root">
      <TopNavBar />

      <main className="public-shell">
        <section className="public-hero">
          <div className="public-hero-copy">
            <div className="public-badge">
              <span className="public-badge-dot" />
              Contact Us
            </div>

            <h1 className="public-hero-title">
              Get in touch with
              <span className="public-highlight">the Alpha Fund team.</span>
            </h1>

            <p className="public-hero-subtitle">
              We are here to help with your questions, feedback, and support needs. Reach out
              through any of the channels below and we will respond as promptly as possible.
            </p>
          </div>

          <div className="public-hero-visual">
            <div className="public-mini-card">
              <div className="public-mini-kicker">Support</div>
              <div className="public-mini-title">Responsive communication when you need it.</div>
              <div className="public-mini-text">
                Whether it is a general question or platform assistance, we aim to keep the
                interaction clear and helpful.
              </div>
            </div>

            <div className="public-mini-card">
              <div className="public-mini-kicker">Availability</div>
              <div className="public-mini-title">Business-ready contact channels.</div>
              <div className="public-mini-text">
                You can reach us by email, phone, or office address for the most appropriate next
                step.
              </div>
            </div>
          </div>
        </section>

        <section className="public-section">
          <div className="public-contact-grid">
            <div className="public-contact-card">
              <div className="public-card-icon">
                <HiOutlineEnvelope />
              </div>
              <h2 className="public-card-title">Email</h2>
              <div className="public-contact-value">support@alphafund.com</div>
            </div>

            <div className="public-contact-card">
              <div className="public-card-icon">
                <HiOutlinePhone />
              </div>
              <h2 className="public-card-title">Phone</h2>
              <div className="public-contact-value">+1 (234) 567-8900</div>
            </div>

            <div className="public-contact-card">
              <div className="public-card-icon">
                <HiOutlineMapPin />
              </div>
              <h2 className="public-card-title">Address</h2>
              <div className="public-contact-value">123 Finance Street, New York, NY 10005, USA</div>
            </div>
          </div>
        </section>

        <section className="public-section">
          <div className="public-section-heading">
            <div>
              <div className="public-section-kicker">Additional information</div>
              <h2 className="public-section-title">Helpful contact details.</h2>
            </div>
          </div>

          <div className="public-feature-grid">
            <div className="public-commitment-card">
              <div className="public-card-icon">
                <HiOutlineClock />
              </div>
              <h3 className="public-card-title">Business Hours</h3>
              <p className="public-card-text">Mon-Fri: 9:00 AM - 6:00 PM EST</p>
            </div>

            <div className="public-commitment-card">
              <div className="public-card-icon">
                <HiOutlineEnvelope />
              </div>
              <h3 className="public-card-title">Response Time</h3>
              <p className="public-card-text">Within 24 hours on business days</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
