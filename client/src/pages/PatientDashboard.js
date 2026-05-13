import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';
import Icon from '../components/Icon';
import './Dashboard.css';

const slides = [
  {
    title: 'Multi-hospital booking made easy',
    text: 'Compare hospitals, view doctor fees, and confirm appointments with clear timing visibility.',
    badge: 'Hospital features'
  },
  {
    title: 'AI assistant with voice guidance',
    text: 'Ask questions, use the microphone, and get booking help or hospital navigation instantly.',
    badge: 'AI features'
  },
  {
    title: 'Doctor services you can trust',
    text: 'Search by specialization, explore heart-based ratings, and read patient comments before you book.',
    badge: 'Doctor services'
  },
  {
    title: 'Emergency-ready support flows',
    text: 'Find hospital details fast and move from discovery to confirmed consultation without confusion.',
    badge: 'Emergency support'
  }
];

export default function PatientDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    API.get('/appointments/my?type=upcoming')
      .then((response) => setAppointments(response.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 4200);
    return () => window.clearInterval(interval);
  }, []);

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const quickStats = useMemo(() => ([
    {
      label: 'Upcoming visits',
      value: appointments.length,
      icon: 'calendar',
      style: { background: '#e7f3ff', color: '#0b68c9' }
    },
    {
      label: 'Hospitals available',
      value: 'Multi',
      icon: 'hospital',
      style: { background: '#edfdf5', color: '#0f8a4d' }
    },
    {
      label: 'Review system',
      value: '❤️',
      icon: 'heart',
      style: { background: '#fff1f5', color: '#d61f69' }
    }
  ]), [appointments.length]);

  return (
    <div className="page-wrap">
      <div className="dash-welcome">
        <div>
          <h1>Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="dash-date">{today}</p>
        </div>
        <Link to="/doctors" className="btn btn-primary btn-lg">Book Appointment</Link>
      </div>

      <div className="hero-carousel card">
        <div className="hero-carousel-track" style={{ transform: `translateX(-${activeSlide * 100}%)` }}>
          {slides.map((slide) => (
            <article key={slide.title} className="hero-slide">
              <span className="hero-slide-badge">{slide.badge}</span>
              <h2>{slide.title}</h2>
              <p>{slide.text}</p>
              <div className="hero-slide-actions">
                <Link to="/doctors" className="btn btn-primary">Explore Doctors</Link>
                <Link to="/appointments" className="btn btn-secondary">View Bookings</Link>
              </div>
            </article>
          ))}
        </div>
        <div className="hero-dots">
          {slides.map((slide, index) => (
            <button key={slide.title} type="button" className={`hero-dot ${index === activeSlide ? 'active' : ''}`} onClick={() => setActiveSlide(index)} />
          ))}
        </div>
      </div>

      <div className="grid-3 dashboard-top-gap">
        {quickStats.map((item) => (
          <div key={item.label} className="stat-card card">
            <div className="stat-icon" style={item.style}><Icon name={item.icon} size={22} /></div>
            <div className="stat-value">{item.value}</div>
            <div className="stat-label">{item.label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header header-row">
          <h3>Upcoming Appointments</h3>
          <Link to="/appointments" className="btn btn-secondary btn-sm">View All</Link>
        </div>

        {loading ? (
          <div className="center-pad"><div className="pulse-loader"></div></div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Icon name="calendar" size={30} /></div>
            <h3>No upcoming appointments</h3>
            <p>Browse doctors and book your first consultation.</p>
            <Link to="/doctors" className="btn btn-primary" style={{ marginTop: 14 }}>Find Doctors</Link>
          </div>
        ) : (
          <div className="appt-list">
            {appointments.slice(0, 5).map((appointment) => (
              <div key={appointment._id} className="appt-item">
                <div className="appt-avatar">{appointment.doctorId?.name?.charAt(0)}</div>
                <div className="appt-info">
                  <div className="appt-doctor">Dr. {appointment.doctorId?.name}</div>
                  <div className="appt-spec">{appointment.doctorId?.specialization}</div>
                  <div className="appt-subtext">{appointment.doctorId?.hospitalId?.name} · Rs. {appointment.consultationFee}</div>
                </div>
                <div className="appt-time">
                  <div className="appt-date">{appointment.date}</div>
                  <div className="appt-slot">{appointment.time}</div>
                </div>
                <span className={`badge badge-${appointment.status}`}>{appointment.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="quick-links">
        <h3 className="section-mini-title">Quick Actions</h3>
        <div className="grid-3">
          <Link to="/doctors" className="quick-card card">
            <div className="quick-icon"><Icon name="search" size={24} /></div>
            <div>
              <div className="quick-label">Search Doctors</div>
              <div className="quick-sub">Filter by hospital, specialty, or date</div>
            </div>
          </Link>
          <Link to="/appointments" className="quick-card card">
            <div className="quick-icon"><Icon name="calendar" size={24} /></div>
            <div>
              <div className="quick-label">My Bookings</div>
              <div className="quick-sub">Review fee details, status, and ratings</div>
            </div>
          </Link>
          <div className="quick-card card">
            <div className="quick-icon"><Icon name="message" size={24} /></div>
            <div>
              <div className="quick-label">Ask the AI assistant</div>
              <div className="quick-sub">Use the floating chat for multilingual voice help</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
