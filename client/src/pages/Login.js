import React, { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import './Auth.css';

const roleContent = {
  patient: {
    title: 'Patient access',
    subtitle: 'Search hospitals, compare doctors, and book paid consultations in minutes.',
    next: '/dashboard',
    helper: 'Use your email and password to access your patient dashboard.'
  },
  doctor: {
    title: 'Doctor workspace',
    subtitle: 'Review appointments, manage timings, and track your daily, monthly, and overall earnings.',
    next: '/doctor',
    helper: 'Your doctor user ID is created by the hospital admin. Default password is your DOB (Format: DDMMYYYY).'
  },
  admin: {
    title: 'Hospital command center',
    subtitle: 'Manage one hospital securely with isolated doctors, patients, analytics, and bookings.',
    next: '/admin',
    helper: 'Each hospital has a separate admin account and data boundary.'
  }
};

export default function Login() {
  const { login, resetDoctorPassword } = useAuth();
  const navigate = useNavigate();
  const { role = 'patient' } = useParams();
  const mode = useMemo(() => roleContent[role], [role]);

  const [form, setForm] = useState({ email: '', password: '' });
  const [resetForm, setResetForm] = useState({ doctorUserId: '', dateOfBirth: '', newPassword: '' });
  const [showReset, setShowReset] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  if (!mode) return <Navigate to="/login/patient" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const user = await login(form.email, form.password, role);
      navigate(roleContent[user.role]?.next || '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const data = await resetDoctorPassword(resetForm);
      setSuccess(`Password updated. Default DOB password format is ${data.defaultPasswordHint}.`);
      setShowReset(false);
      setResetForm({ doctorUserId: '', dateOfBirth: '', newPassword: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-hero">
          <div className="hero-icon"><Icon name="hospital" size={32} /></div>
          <h1>PulseCare Nexus</h1>
          <p>Modern multi-hospital operations for patients, doctors, and admins with secure email-first access and elegant booking workflows.</p>
          <div className="hero-features">
            <div className="hero-feat"><span><Icon name="check" size={13} /></span> Hospital-isolated admin control</div>
            <div className="hero-feat"><span><Icon name="check" size={13} /></span> Doctor earnings and heart ratings</div>
            <div className="hero-feat"><span><Icon name="check" size={13} /></span> AI assistant with voice guidance</div>
          </div>
          <div className="auth-preview">
            <div className="auth-preview-line">
              <span>Live mode</span>
              <strong>Email + password only</strong>
            </div>
            <div className="auth-preview-line">
              <span>Hospitals</span>
              <strong>Independent admin zones</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card auth-card-tall">
          <Link to="/" className="auth-back-link">
            <span className="auth-back-icon">&larr;</span>
            <span>Back to Home</span>
          </Link>

          <div className="auth-role-content">
            <div className="auth-card-header">
              <h2>{mode.title}</h2>
              <p>{mode.subtitle}</p>
            </div>

            <div className="role-tabs" aria-label="Choose login type">
              {Object.keys(roleContent).map((roleKey) => (
                <Link key={roleKey} to={`/login/${roleKey}`} className={`role-tab ${role === roleKey ? 'active' : ''}`}>
                  {roleKey}
                </Link>
              ))}
            </div>

            <div className="demo-creds">{mode.helper}</div>

            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>{role === 'doctor' ? 'Doctor User ID' : 'Email address'}</label>
                <input
                  className="form-control"
                  type={role === 'doctor' ? 'text' : 'email'}
                  placeholder={role === 'doctor' ? 'DOC-0001' : 'you@hospital.com'}
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input
                  className="form-control"
                  type="password"
                  placeholder={role === 'doctor' ? "DDMMYYYY (e.g. 11112001)" : "Enter your password"}
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  required
                />
              </div>
              <button className="btn btn-primary btn-lg auth-full" disabled={loading}>
                {loading ? 'Signing in...' : `Sign in as ${role}`}
              </button>
            </form>

            {role === 'doctor' && (
              <button type="button" className="auth-inline-link" onClick={() => setShowReset((current) => !current)}>
                Forgot Password? Reset with DOB verification
              </button>
            )}

            {showReset && (
              <form className="reset-card" onSubmit={handleReset}>
                <div className="form-group">
                  <label>Doctor User ID</label>
                  <input className="form-control" value={resetForm.doctorUserId} onChange={(event) => setResetForm({ ...resetForm, doctorUserId: event.target.value })} required />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label>DOB</label>
                    <input className="form-control" type="date" value={resetForm.dateOfBirth} onChange={(event) => setResetForm({ ...resetForm, dateOfBirth: event.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>New Password</label>
                    <input className="form-control" type="password" minLength={6} value={resetForm.newPassword} onChange={(event) => setResetForm({ ...resetForm, newPassword: event.target.value })} required />
                  </div>
                </div>
                <button className="btn btn-secondary auth-full" disabled={loading}>
                  {loading ? 'Resetting...' : 'Reset Doctor Password'}
                </button>
              </form>
            )}

            <p className="auth-footer">
              {role === 'patient' && <>New patient? <Link to="/register/patient">Create account</Link></>}
              {role === 'admin' && <>New hospital? <Link to="/register/admin">Register admin</Link></>}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
