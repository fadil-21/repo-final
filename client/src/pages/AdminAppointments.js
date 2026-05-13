import React, { useEffect, useState } from 'react';
import API from '../utils/api';
import './Dashboard.css';

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [filters, setFilters] = useState({ status: '', date: '' });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const fetchAppointments = async (page = 1) => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 10 });
    if (filters.status) params.set('status', filters.status);
    if (filters.date) params.set('date', filters.date);
    const { data } = await API.get(`/appointments?${params.toString()}`);
    setAppointments(data.appointments);
    setPagination({ page: data.page, pages: data.pages, total: data.total });
    setLoading(false);
  };

  useEffect(() => { fetchAppointments(1); }, [filters.status, filters.date]);

  return (
    <div className="page-wrap">
      <div className="page-header">
        <h1>Hospital appointments</h1>
        <p>{pagination.total} appointments in your hospital scope</p>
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
        {loading ? (
          <div className="center-pad"><div className="pulse-loader"></div></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date</th>
                  <th>Fee</th>
                  <th>Payment</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appointment) => (
                  <tr key={appointment._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{appointment.patientId?.name}</div>
                      <div className="table-sub">{appointment.patientId?.email}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>Dr. {appointment.doctorId?.name}</div>
                      <div className="table-sub">{appointment.doctorId?.specialization}</div>
                    </td>
                    <td>{appointment.date} - {appointment.time}</td>
                    <td>Rs. {appointment.consultationFee}</td>
                    <td>{appointment.paymentStatus}</td>
                    <td><span className={`badge badge-${appointment.status}`}>{appointment.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
