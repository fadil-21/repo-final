import React, { useEffect, useState } from 'react';
import API from '../utils/api';
import Icon from '../components/Icon';
import './Dashboard.css';

const emptyDoctor = {
  name: '',
  dateOfBirth: '',
  gender: 'male',
  specialization: '',
  experience: '',
  consultationFee: 500,
  phone: '',
  email: ''
};

const slotTimes = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'];

export default function ManageDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState(emptyDoctor);
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState('');
  const [slotDoctor, setSlotDoctor] = useState(null);
  const [slots, setSlots] = useState([{ date: '', time: '' }]);
  const [modal, setModal] = useState('');

  const loadDoctors = async () => {
    const { data } = await API.get('/doctors/admin/list');
    setDoctors(data);
  };

  useEffect(() => { loadDoctors().catch(console.error); }, []);

  const saveDoctor = async () => {
    try {
      if (editId) {
        await API.put(`/doctors/${editId}`, form);
        setMessage('Doctor updated.');
      } else {
        const { data } = await API.post('/doctors', form);
        setMessage(`Doctor created. User ID: ${data.credentials.doctorUserId}, password: ${data.credentials.defaultPassword}`);
      }
      setForm(emptyDoctor);
      setEditId(null);
      setModal('');
      loadDoctors();
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Error saving doctor');
    }
  };

  const deleteDoctor = async (id) => {
    if (!window.confirm('Delete this doctor?')) return;
    await API.delete(`/doctors/${id}`);
    setMessage('Doctor deleted.');
    loadDoctors();
  };

  const saveSlots = async () => {
    const validSlots = slots.filter((slot) => slot.date && slot.time);
    await API.post(`/doctors/${slotDoctor._id}/slots`, { slots: validSlots });
    setSlots([{ date: '', time: '' }]);
    setModal('');
    setMessage('Doctor timings updated.');
    loadDoctors();
  };

  return (
    <div className="page-wrap">
      <div className="dash-welcome">
        <div>
          <h1>Manage doctors</h1>
          <p className="dash-date">{doctors.length} doctors in your hospital</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(emptyDoctor); setEditId(null); setModal('doctor'); }}>Add doctor</button>
      </div>

      {message && <div className="alert alert-info">{message}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Doctor</th>
                <th>User ID</th>
                <th>Gender</th>
                <th>Specialization</th>
                <th>Fee</th>
                <th>Hearts</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((doctor) => (
                <tr key={doctor._id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>Dr. {doctor.name}</div>
                    <div className="table-sub">{doctor.email}</div>
                  </td>
                  <td>{doctor.doctorUserId}</td>
                  <td>{doctor.gender === 'male' ? 'Male 👨' : 'Female 👩'}</td>
                  <td>{doctor.specialization}</td>
                  <td>Rs. {doctor.consultationFee}</td>
                  <td>{doctor.averageRating?.toFixed(1) || '0.0'} · {doctor.totalRatings || 0}</td>
                  <td>
                    <div className="button-row">
                      <button className="btn btn-secondary btn-sm" onClick={() => { setForm({ ...doctor, dateOfBirth: doctor.dateOfBirth?.slice?.(0, 10) || '' }); setEditId(doctor._id); setModal('doctor'); }}>Edit</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => { setSlotDoctor(doctor); setSlots([{ date: '', time: '' }]); setModal('slots'); }}>Slots</button>
                      <button className="btn btn-danger btn-sm" onClick={() => deleteDoctor(doctor._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal === 'doctor' && (
        <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && setModal('')}>
          <div className="modal" style={{ maxWidth: '720px', padding: '0' }}>
            <div className="modal-header" style={{ background: 'var(--teal-pale)', borderTopLeftRadius: 'var(--radius)', borderTopRightRadius: 'var(--radius)', padding: '24px 30px' }}>
              <h2 style={{ color: 'var(--teal-dark)', margin: 0 }}>{editId ? 'Edit Doctor Profile' : 'Register New Doctor'}</h2>
              <button className="modal-close" onClick={() => setModal('')} style={{ color: 'var(--teal-dark)' }}>x</button>
            </div>
            <div className="modal-body" style={{ padding: '30px' }}>
              <h3 style={{ fontSize: '15px', color: 'var(--slate)', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>Personal Details</h3>
              <div className="form-group"><label>Full Name</label><input className="form-control" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Dr. John Doe" /></div>
              
              <div className="grid-2">
                <div className="form-group"><label>Date of Birth</label><input className="form-control" type="date" value={form.dateOfBirth} onChange={(event) => setForm({ ...form, dateOfBirth: event.target.value })} /></div>
                <div className="form-group"><label>Gender</label><select className="form-control" value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })}><option value="male">Male 👨</option><option value="female">Female 👩</option></select></div>
              </div>

              <h3 style={{ fontSize: '15px', color: 'var(--slate)', marginBottom: '16px', marginTop: '24px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>Contact Information</h3>
              <div className="grid-2">
                <div className="form-group"><label>Email Address</label><input className="form-control" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="doctor@hospital.com" /></div>
                <div className="form-group"><label>Phone Number</label><input className="form-control" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+1 234 567 8900" /></div>
              </div>

              <h3 style={{ fontSize: '15px', color: 'var(--slate)', marginBottom: '16px', marginTop: '24px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>Professional Details</h3>
              <div className="grid-2">
                <div className="form-group"><label>Specialization</label><input className="form-control" value={form.specialization} onChange={(event) => setForm({ ...form, specialization: event.target.value })} placeholder="e.g. Cardiology, Pediatrics" /></div>
                <div className="form-group"><label>Experience (Years)</label><input className="form-control" type="number" value={form.experience} onChange={(event) => setForm({ ...form, experience: event.target.value })} placeholder="e.g. 5" /></div>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}><label>Consultation Fee (Rs.)</label><input className="form-control" type="number" value={form.consultationFee} onChange={(event) => setForm({ ...form, consultationFee: event.target.value })} placeholder="500" /></div>
            </div>
            <div className="modal-footer" style={{ padding: '20px 30px', background: 'var(--bg)', borderBottomLeftRadius: 'var(--radius)', borderBottomRightRadius: 'var(--radius)' }}>
              <button className="btn btn-secondary" onClick={() => setModal('')}>Cancel</button>
              <button className="btn btn-primary" onClick={saveDoctor} style={{ minWidth: '160px' }}>{editId ? 'Update Doctor' : 'Register Doctor'}</button>
            </div>
          </div>
        </div>
      )}

      {modal === 'slots' && slotDoctor && (
        <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && setModal('')}>
          <div className="modal">
            <div className="modal-header">
              <h2>Manage timings for Dr. {slotDoctor.name}</h2>
              <button className="modal-close" onClick={() => setModal('')}>x</button>
            </div>
            <div className="modal-body">
              {slots.map((slot, index) => (
                <div key={index} className="grid-2 inline-gap">
                  <div className="form-group"><label>Date</label><input className="form-control" type="date" value={slot.date} onChange={(event) => setSlots(slots.map((current, currentIndex) => currentIndex === index ? { ...current, date: event.target.value } : current))} /></div>
                  <div className="form-group"><label>Time</label><select className="form-control" value={slot.time} onChange={(event) => setSlots(slots.map((current, currentIndex) => currentIndex === index ? { ...current, time: event.target.value } : current))}><option value="">Select</option>{slotTimes.map((time) => <option key={time}>{time}</option>)}</select></div>
                </div>
              ))}
              <div className="button-row">
                <button className="btn btn-secondary btn-sm" onClick={() => setSlots([...slots, { date: '', time: '' }])}>Add row</button>
                <button className="btn btn-primary btn-sm" onClick={saveSlots}>Save slots</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
