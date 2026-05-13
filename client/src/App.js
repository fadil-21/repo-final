import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ChatAssistant from './components/ChatAssistant';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import PatientDashboard from './pages/PatientDashboard';
import DoctorList from './pages/DoctorList';
import BookAppointment from './pages/BookAppointment';
import MyAppointments from './pages/MyAppointments';
import DoctorDashboard from './pages/DoctorDashboard';
import AdminDashboard from './pages/AdminDashboard';
import ManageDoctors from './pages/ManageDoctors';
import AdminAppointments from './pages/AdminAppointments';
import ManagePatients from './pages/ManagePatients';
import './App.css';

const roleHome = {
  patient: '/dashboard',
  doctor: '/doctor',
  admin: '/admin'
};

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen"><div className="pulse-loader"></div></div>;
  if (!user) return <Navigate to="/login/patient" replace />;
  if (role && user.role !== role) return <Navigate to={roleHome[user.role] || '/dashboard'} replace />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const selector = [
      '.page-header',
      '.dash-welcome',
      '.filters-bar',
      '.card',
      '.doctor-card',
      '.quick-card',
      '.appt-card',
      '.feature-panel',
      '.hero-card'
    ].join(',');

    const elements = Array.from(document.querySelectorAll(selector));
    if (!('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('reveal-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });

    elements.forEach((element, index) => {
      element.classList.remove('reveal-visible');
      element.classList.add('reveal-on-scroll');
      element.style.setProperty('--reveal-delay', `${Math.min(index % 7, 6) * 40}ms`);
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, [location.pathname]);

  const showShell = user && location.pathname !== '/';
  const hideAssistant = location.pathname.startsWith('/login') || location.pathname.startsWith('/register');

  return (
    <>
      {showShell && <Navbar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Navigate to="/login/patient" replace />} />
        <Route path="/login/:role" element={<Login />} />
        <Route path="/register" element={<Navigate to="/register/patient" replace />} />
        <Route path="/register/:mode" element={<Register />} />
        <Route path="/dashboard" element={<ProtectedRoute role="patient"><PatientDashboard /></ProtectedRoute>} />
        <Route path="/doctors" element={<ProtectedRoute role="patient"><DoctorList /></ProtectedRoute>} />
        <Route path="/book/:doctorId" element={<ProtectedRoute role="patient"><BookAppointment /></ProtectedRoute>} />
        <Route path="/appointments" element={<ProtectedRoute role="patient"><MyAppointments /></ProtectedRoute>} />
        <Route path="/doctor" element={<ProtectedRoute role="doctor"><DoctorDashboard /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/doctors" element={<ProtectedRoute role="admin"><ManageDoctors /></ProtectedRoute>} />
        <Route path="/admin/appointments" element={<ProtectedRoute role="admin"><AdminAppointments /></ProtectedRoute>} />
        <Route path="/admin/patients" element={<ProtectedRoute role="admin"><ManagePatients /></ProtectedRoute>} />
      </Routes>
      {!hideAssistant && <ChatAssistant />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
