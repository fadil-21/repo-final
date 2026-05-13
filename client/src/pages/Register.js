import React, { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import './Auth.css';

const modes = {
  patient: {
    title: 'Create patient account',
    subtitle: 'Save your profile once and book across multiple hospitals with clear fee visibility.',
    next: '/dashboard'
  },
  admin: {
    title: 'Register hospital admin',
    subtitle: 'Create a separate admin zone for one hospital with fully isolated data access.',
    next: '/admin'
  }
};

export default function Register() {
  const { registerPatient, registerAdmin } = useAuth();
  const navigate = useNavigate();
  const { mode = 'patient' } = useParams();
  const currentMode = useMemo(() => modes[mode], [mode]);

  const [patientForm, setPatientForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    dateOfBirth: '',
    gender: 'other'
  });
  const [adminForm, setAdminForm] = useState({
    hospitalName: '',
    hospitalAddress: '',
    pincode: '',
    adminName: '',
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!currentMode) return <Navigate to="/register/patient" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (mode === 'admin') {
        await registerAdmin(adminForm);
      } else {
        await registerPatient(patientForm);
      }
      navigate(currentMode.next);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-hero">
          <div className="hero-icon"><Icon name={mode === 'admin' ? 'hospital' : 'heart'} size={32} /></div>
          <h1>PulseCare Nexus</h1>
          <p>{mode === 'admin' ? 'Launch a dedicated hospital control layer with doctor management, patient visibility, and revenue insights.' : 'Join the patient experience with doctor discovery, appointment tracking, fee clarity, and AI assistance.'}</p>
          <div className="hero-features">
            <div className="hero-feat"><span><Icon name="check" size={13} /></span> Email and password authentication</div>
            <div className="hero-feat"><span><Icon name="check" size={13} /></span> Responsive futuristic healthcare UI</div>
            <div className="hero-feat"><span><Icon name="check" size={13} /></span> Secure role-based access</div>
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card auth-card-tall">
          <Link to="/" className="auth-back-link">
            <span className="auth-back-icon">&larr;</span>
            <span>Back to Home</span>
          </Link>

          <div className="auth-card-header">
            <h2>{currentMode.title}</h2>
            <p>{currentMode.subtitle}</p>
          </div>

          <div className="role-tabs" aria-label="Choose registration type">
            <Link to="/register/patient" className={`role-tab ${mode === 'patient' ? 'active' : ''}`}>patient</Link>
            <Link to="/register/admin" className={`role-tab ${mode === 'admin' ? 'active' : ''}`}>admin</Link>
            <Link to="/login/patient" className="role-tab">login</Link>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'admin' ? (
              <>
                <div className="grid-2">
                  <div className="form-group">
                    <label>Hospital Name</label>
                    <input className="form-control" value={adminForm.hospitalName} onChange={(event) => setAdminForm({ ...adminForm, hospitalName: event.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Pincode</label>
                    <input className="form-control" value={adminForm.pincode} onChange={(event) => setAdminForm({ ...adminForm, pincode: event.target.value })} required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Hospital Address</label>
                  <textarea className="form-control" rows={3} value={adminForm.hospitalAddress} onChange={(event) => setAdminForm({ ...adminForm, hospitalAddress: event.target.value })} required />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label>Admin Name</label>
                    <input className="form-control" value={adminForm.adminName} onChange={(event) => setAdminForm({ ...adminForm, adminName: event.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input className="form-control" type="email" value={adminForm.email} onChange={(event) => setAdminForm({ ...adminForm, email: event.target.value })} required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Password</label>
                  <input className="form-control" type="password" minLength={6} value={adminForm.password} onChange={(event) => setAdminForm({ ...adminForm, password: event.target.value })} required />
                </div>
              </>
            ) : (
              <>
                <div className="form-group">
                  <label>Full Name</label>
                  <input className="form-control" value={patientForm.name} onChange={(event) => setPatientForm({ ...patientForm, name: event.target.value })} required />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label>Email</label>
                    <input className="form-control" type="email" value={patientForm.email} onChange={(event) => setPatientForm({ ...patientForm, email: event.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Phone</label>
                    <input className="form-control" value={patientForm.phone} onChange={(event) => setPatientForm({ ...patientForm, phone: event.target.value })} />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label>Date of Birth</label>
                    <input className="form-control" type="date" value={patientForm.dateOfBirth} onChange={(event) => setPatientForm({ ...patientForm, dateOfBirth: event.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Gender</label>
                    <select className="form-control" value={patientForm.gender} onChange={(event) => setPatientForm({ ...patientForm, gender: event.target.value })}>
                      <option value="other">Prefer not to say</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Password</label>
                  <input className="form-control" type="password" minLength={6} value={patientForm.password} onChange={(event) => setPatientForm({ ...patientForm, password: event.target.value })} required />
                </div>
              </>
            )}

            <button className="btn btn-primary btn-lg auth-full" disabled={loading}>
              {loading ? 'Creating account...' : mode === 'admin' ? 'Register Hospital Admin' : 'Create Patient Account'}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to={`/login/${mode === 'admin' ? 'admin' : 'patient'}`}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
