import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import Icon from '../components/Icon';
import './Dashboard.css';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentAppointments, setRecentAppointments] = useState([]);

  useEffect(() => {
    Promise.all([
      API.get('/appointments/stats'),
      API.get('/appointments?limit=5')
    ]).then(([statsResponse, appointmentsResponse]) => {
      setStats(statsResponse.data);
      setRecentAppointments(appointmentsResponse.data.appointments || []);
    }).catch(console.error);
  }, []);

  if (!stats) return <div className="loading-screen"><div className="pulse-loader"></div></div>;

  const statItems = [
    { label: 'Total patients', value: stats.totalPatients, icon: 'users', style: { background: '#e8f2ff', color: '#0b68c9' } },
    { label: 'Total doctors', value: stats.totalDoctors, icon: 'doctor', style: { background: '#ecfdf5', color: '#0f8a4d' } },
    { label: 'Appointments', value: stats.totalAppointments, icon: 'clipboard', style: { background: '#fff7ed', color: '#c2410c' } },
    { label: 'Active bookings', value: stats.activeBookings, icon: 'calendar', style: { background: '#eef2ff', color: '#4338ca' } },
    { label: 'Cancelled today', value: stats.cancelledToday, icon: 'x', style: { background: '#fef2f2', color: '#b91c1c' } }
  ];

  return (
    <div className="page-wrap">
      <div className="page-header">
        <h1>Hospital admin dashboard</h1>
        <p>Monitor bookings, doctor performance, and operational flow for your hospital only.</p>
      </div>

      <div className="admin-stats">
        {statItems.map((item) => (
          <div key={item.label} className="stat-card card">
            <div className="stat-icon" style={item.style}><Icon name={item.icon} size={22} /></div>
            <div className="stat-value">{item.value}</div>
            <div className="stat-label">{item.label}</div>
          </div>
        ))}
      </div>

      <div className="grid-2 dashboard-top-gap">
        <Link to="/admin/doctors" className="admin-quick-card card">
          <div className="aqc-icon" style={{ background: '#ecfdf5', color: '#0f8a4d' }}><Icon name="doctor" size={24} /></div>
          <div>
            <h3>Manage doctors</h3>
            <p>Add doctors, generate doctor IDs, and manage timings securely.</p>
          </div>
          <span className="aqc-arrow">→</span>
        </Link>
        <Link to="/admin/appointments" className="admin-quick-card card">
          <div className="aqc-icon" style={{ background: '#e8f2ff', color: '#0b68c9' }}><Icon name="calendar" size={24} /></div>
          <div>
            <h3>View appointments</h3>
            <p>Track appointment flow, payment status, and hospital demand trends.</p>
          </div>
          <span className="aqc-arrow">→</span>
        </Link>
      </div>

      <div className="grid-2 dashboard-top-gap">
        <div className="card panel-pad">
          <h3>Doctor revenue analytics</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Daily</th>
                  <th>Monthly</th>
                  <th>Overall</th>
                  <th>Hearts</th>
                </tr>
              </thead>
              <tbody>
                {stats.revenueByDoctor?.map((doctor) => (
                  <tr key={doctor._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>Dr. {doctor.name}</div>
                      <div className="table-sub">{doctor.doctorUserId}</div>
                    </td>
                    <td>Rs. {doctor.daily}</td>
                    <td>Rs. {doctor.monthly}</td>
                    <td>Rs. {doctor.overall}</td>
                    <td>{doctor.averageRating?.toFixed(1) || '0.0'} · {doctor.totalRatings || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card panel-pad">
          <h3>Recent appointments</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentAppointments.map((appointment) => (
                  <tr key={appointment._id}>
                    <td>{appointment.patientId?.name}</td>
                    <td>Dr. {appointment.doctorId?.name}</td>
                    <td>{appointment.date} · {appointment.time}</td>
                    <td><span className={`badge badge-${appointment.status}`}>{appointment.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
