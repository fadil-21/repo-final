import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login/patient');
  };

  const patientLinks = [
    { to: '/dashboard', label: 'Patient', icon: 'dashboard' },
    { to: '/doctors', label: 'Find Doctors', icon: 'search' },
    { to: '/appointments', label: 'Bookings', icon: 'calendar' }
  ];

  const doctorLinks = [
    { to: '/doctor', label: 'Doctor Desk', icon: 'doctor' }
  ];

  const adminLinks = [
    { to: '/admin', label: 'Overview', icon: 'dashboard' },
    { to: '/admin/doctors', label: 'Doctors', icon: 'doctor' },
    { to: '/admin/appointments', label: 'Appointments', icon: 'calendar' },
    { to: '/admin/patients', label: 'Patients', icon: 'users' }
  ];

  const links = user?.role === 'admin' ? adminLinks : user?.role === 'doctor' ? doctorLinks : patientLinks;
  const hospitalName = user?.hospital?.name || 'Multi-Hospital Care';

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon"><Icon name="heart" size={19} /></span>
          <span className="brand-text">PulseCare Nexus</span>
        </Link>

        <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`nav-link ${location.pathname === link.to ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon name={link.icon} size={17} /> {link.label}
            </Link>
          ))}
        </div>

        <div className="navbar-right">
          <div className="user-info">
            <div className="user-avatar">{user?.name?.charAt(0)}</div>
            <div className="user-meta">
              <span className="user-name">{user?.name}</span>
              <span className="user-role">{user?.role} · {hospitalName}</span>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={handleLogout}>Logout</button>
        </div>

        <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">
          <Icon name={menuOpen ? 'x' : 'menu'} size={22} />
        </button>
      </div>
    </nav>
  );
}
