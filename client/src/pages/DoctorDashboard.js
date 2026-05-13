import React, { useEffect, useMemo, useState } from 'react';
import API from '../utils/api';
import Icon from '../components/Icon';
import './Dashboard.css';

const timeOptions = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'];
const today = new Date().toISOString().slice(0, 10);

export default function DoctorDashboard() {
  const [doctor, setDoctor] = useState(null);
  const [earnings, setEarnings] = useState({ daily: 0, monthly: 0, overall: 0 });
  const [appointments, setAppointments] = useState([]);
  const [filters, setFilters] = useState({ status: '', date: '' });
  const [slots, setSlots] = useState([{ date: '', time: '' }]);
  const [message, setMessage] = useState('');

  const loadData = async () => {
    const query = new URLSearchParams();
    if (filters.status) query.set('status', filters.status);
    if (filters.date) query.set('date', filters.date);
    const [doctorResponse, appointmentResponse] = await Promise.all([
      API.get('/doctors/me'),
      API.get(`/appointments/doctor/my${query.toString() ? `?${query.toString()}` : ''}`)
    ]);
    setDoctor(doctorResponse.data.doctor);
    setEarnings(doctorResponse.data.earnings || { daily: 0, monthly: 0, overall: 0 });
    setAppointments(appointmentResponse.data.appointments || []);
  };

  useEffect(() => {
    loadData().catch(console.error);
  }, [filters.status, filters.date]);

  const stats = useMemo(() => ([
    { label: 'Daily earnings', value: `Rs. ${earnings.daily || 0}`, icon: 'money', style: { background: '#ecfdf5', color: '#0f8a4d' } },
    { label: 'Monthly earnings', value: `Rs. ${earnings.monthly || 0}`, icon: 'money', style: { background: '#eff6ff', color: '#2563eb' } },
    { label: 'Overall earnings', value: `Rs. ${earnings.overall || 0}`, icon: 'money', style: { background: '#fff7ed', color: '#c2410c' } },
    { label: 'Heart rating', value: (doctor?.averageRating || 0).toFixed(1), icon: 'heart', style: { background: '#fff1f5', color: '#d61f69' } }
  ]), [doctor?.averageRating, earnings]);

  const updateAppointment = async (id, action) => {
    await API.put(`/appointments/${id}/${action}`);
    setMessage(`Appointment ${action}ed successfully.`);
    loadData();
  };

  const saveSlots = async () => {
    const validSlots = slots.filter((slot) => slot.date && slot.time);
    if (!validSlots.length) {
      setMessage('Add at least one timing row.');
      return;
    }
    await API.post('/doctors/me/slots', { slots: validSlots });
    setSlots([{ date: '', time: '' }]);
    setMessage('Timings updated.');
    loadData();
  };

  const removeSlot = async (slotId) => {
    await API.delete(`/doctors/me/slots/${slotId}`);
    setMessage('Timing removed.');
    loadData();
  };

  return (
    <div className="page-wrap">
      <div className="page-header">
        <h1>{doctor ? `Dr. ${doctor.name}` : 'Doctor dashboard'}</h1>
        <p>{doctor ? `${doctor.specialization} · ${doctor.hospitalId?.name}` : 'Appointments, timings, and earnings overview'}</p>
      </div>

      {message && <div className="alert alert-info">{message}</div>}

      <div className="admin-stats">
        {stats.map((item) => (
          <div key={item.label} className="stat-card card">
            <div className="stat-icon" style={item.style}><Icon name={item.icon} size={22} /></div>
            <div className="stat-value">{item.value}</div>
            <div className="stat-label">{item.label}</div>
          </div>
        ))}
      </div>

      <div className="grid-2 dashboard-top-gap">
        <div className="card panel-pad">
          <h3>Manage availability</h3>
          {slots.map((slot, index) => (
            <div key={`${slot.date}-${index}`} className="grid-2 inline-gap">
              <div className="form-group">
                <label>Date</label>
                <input className="form-control" type="date" min={today} value={slot.date} onChange={(event) => setSlots(slots.map((current, currentIndex) => currentIndex === index ? { ...current, date: event.target.value } : current))} />
              </div>
              <div className="form-group">
                <label>Time</label>
                <select className="form-control" value={slot.time} onChange={(event) => setSlots(slots.map((current, currentIndex) => currentIndex === index ? { ...current, time: event.target.value } : current))}>
                  <option value="">Select time</option>
                  {timeOptions.map((time) => <option key={time}>{time}</option>)}
                </select>
              </div>
            </div>
          ))}
          <div className="button-row">
            <button className="btn btn-secondary btn-sm" onClick={() => setSlots([...slots, { date: '', time: '' }])}>Add row</button>
            <button className="btn btn-primary btn-sm" onClick={saveSlots}>Save timings</button>
          </div>
        </div>

        <div className="card panel-pad">
          <h3>Upcoming timings</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {doctor?.availableSlots?.filter((slot) => slot.date >= today).map((slot) => (
                  <tr key={slot._id}>
                    <td>{slot.date}</td>
                    <td>{slot.time}</td>
                    <td><span className={`badge ${slot.isBooked ? 'badge-cancelled' : 'badge-completed'}`}>{slot.isBooked ? 'Booked' : 'Free'}</span></td>
                    <td><button className="btn btn-danger btn-sm" disabled={slot.isBooked} onClick={() => removeSlot(slot._id)}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="filters-bar">
        <div className="form-group">
          <label>Status</label>
          <select className="form-control" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div className="form-group">
          <label>Date</label>
          <input className="form-control" type="date" value={filters.date} onChange={(event) => setFilters({ ...filters, date: event.target.value })} />
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Date</th>
                <th>Time</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appointment) => (
                <tr key={appointment._id}>
                  <td>{appointment.patientId?.name}</td>
                  <td>{appointment.date}</td>
                  <td>{appointment.time}</td>
                  <td>Rs. {appointment.consultationFee}</td>
                  <td><span className={`badge badge-${appointment.status}`}>{appointment.status}</span></td>
                  <td>
                    <div className="button-row">
                      {appointment.status === 'pending' && <button className="btn btn-success btn-sm" onClick={() => updateAppointment(appointment._id, 'accept')}>Accept</button>}
                      {['accepted', 'booked'].includes(appointment.status) && <button className="btn btn-success btn-sm" onClick={() => updateAppointment(appointment._id, 'complete')}>Complete</button>}
                      {['pending', 'accepted', 'booked'].includes(appointment.status) && <button className="btn btn-danger btn-sm" onClick={() => updateAppointment(appointment._id, 'cancel')}>Cancel</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
