import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import './Home.css';

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const roleHome = {
    patient: '/dashboard',
    doctor: '/doctor',
    admin: '/admin'
  };

  return (
    <div className="home-page">
      <nav className="home-nav">
        <div className="home-nav-inner">
          <Link to="/" className="apple-brand">
            <span className="brand-icon-wrapper">
              <Icon name="heart" size={18} className="heart-icon" />
            </span>
            <span className="brand-text-hover">PulseCare Nexus</span>
          </Link>
          <div className="home-nav-links">
            <a href="#modules">Modules</a>
            <a href="#features">Features</a>
            <a href="#security">Security</a>
            <button className="home-nav-btn" onClick={() => navigate(user ? roleHome[user.role] : '/login/patient')}>
              {user ? 'Open Dashboard' : 'Login'}
            </button>
          </div>
        </div>
      </nav>

      <main>
        <section className="hero">
          <div className="hero-content">
            <p className="hero-kicker">Future-ready hospital operations</p>
            <h1>One intelligent healthcare platform for patients, doctors, and hospitals.</h1>
            <p className="hero-subtitle">
              Search specialists across hospitals, book fee-transparent consultations, manage doctor operations, track revenue analytics,
              and guide patients with an AI assistant that supports voice interaction.
            </p>
            <div className="hero-actions">
              <button className="btn btn-primary btn-lg" onClick={() => navigate(user ? roleHome[user.role] : '/register/patient')}>
                {user ? 'Continue' : 'Start as Patient'}
              </button>
              <Link to="/register/admin" className="btn btn-secondary btn-lg">Register Hospital Admin</Link>
            </div>
            <div className="hero-highlights">
              <span>Multi-hospital isolation</span>
              <span>Heart-based doctor ratings</span>
              <span>AI chat and voice assistance</span>
            </div>
          </div>

          <div className="hero-visual">
            <img src="/portal-hero.png" alt="" />
            <div className="hero-visual-card hero-visual-card-top">
              <span className="status-dot"></span>
              <div>
                <strong>Doctor analytics live</strong>
                <span>Daily, monthly, and total revenue</span>
              </div>
            </div>
            <div className="hero-visual-card hero-visual-card-bottom">
              <div className="mini-avatar">AI</div>
              <div>
                <strong>Voice-enabled care assistant</strong>
                <span>Booking guidance in multiple languages</span>
              </div>
            </div>
          </div>
        </section>

        <section className="metrics-strip">
          <div>
            <strong>3 Roles</strong>
            <span>Patient, Doctor, and Admin portals</span>
          </div>
          <div>
            <strong>1 Platform</strong>
            <span>Shared system with isolated hospital control</span>
          </div>
          <div>
            <strong>24/7</strong>
            <span>AI support for navigation and booking help</span>
          </div>
        </section>

        <section id="modules" className="section">
          <div className="section-heading">
            <h2>Purpose-built modules for every healthcare stakeholder</h2>
            <p>From first booking to doctor revenue tracking, every workflow stays clear, secure, and fast.</p>
          </div>
          <div className="services-grid">
            <article className="card service-card">
              <h3>Patient experience</h3>
              <p>Search doctors, compare hospitals, view consultation fees, book appointments, and rate visits with hearts.</p>
            </article>
            <article className="card service-card">
              <h3>Doctor workspace</h3>
              <p>Manage timings, review patient requests, complete visits, and watch earnings update across daily and monthly views.</p>
            </article>
            <article className="card service-card">
              <h3>Hospital admin center</h3>
              <p>Add doctors with generated IDs, manage staff for one hospital, and inspect appointment and revenue analytics securely.</p>
            </article>
          </div>
        </section>

        <section id="features" className="section section-alt">
          <div className="section-heading">
            <h2>Modern features that make the platform feel truly alive</h2>
          </div>
          <div className="steps-grid">
            <article className="step-card">
              <span>01</span>
              <h3>AI assistant + voice</h3>
              <p>Patients can ask hospital or booking questions, use the microphone, and hear spoken replies back.</p>
            </article>
            <article className="step-card">
              <span>02</span>
              <h3>Revenue intelligence</h3>
              <p>Admins and doctors see performance through daily, monthly, and overall earnings tied to consultation fees.</p>
            </article>
            <article className="step-card">
              <span>03</span>
              <h3>Responsive futuristic UI</h3>
              <p>Animated, glassy dashboards and card systems keep the product polished across desktop and mobile.</p>
            </article>
          </div>
        </section>

        <section id="security" className="section">
          <div className="section-heading">
            <h2>Security and scale are built into the foundation</h2>
          </div>
          <div className="trust-grid">
            <article className="trust-item card">
              <h3>Email and password only</h3>
              <p>Google login and phone login are removed entirely to keep authentication simple and controlled.</p>
            </article>
            <article className="trust-item card">
              <h3>Hospital data isolation</h3>
              <p>Each admin only works with doctors, appointments, and patients connected to their own hospital scope.</p>
            </article>
            <article className="trust-item card">
              <h3>Role-based access</h3>
              <p>Patients, doctors, and admins each get a separate interface backed by protected API access rules.</p>
            </article>
          </div>
        </section>

        <section className="final-cta">
          <h2>Build trust from the first click to the final consultation.</h2>
          <p>Register a patient account, launch a hospital admin workspace, or open your existing dashboard now.</p>
          <button className="btn btn-primary btn-lg" onClick={() => navigate(user ? roleHome[user.role] : '/login/patient')}>
            {user ? 'Continue to Dashboard' : 'Open Secure Login'}
          </button>
        </section>
      </main>

      <footer className="home-footer">
        <p>Copyright {new Date().getFullYear()} PulseCare Nexus. Multi-hospital healthcare management.</p>
      </footer>
    </div>
  );
}
