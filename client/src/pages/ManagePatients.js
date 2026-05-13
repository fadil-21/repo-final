import React, { useEffect, useState } from 'react';
import API from '../utils/api';
import './Dashboard.css';

export default function ManagePatients() {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');

  const loadPatients = async () => {
    const params = new URLSearchParams({ limit: 20 });
    if (search) params.set('search', search);
    const { data } = await API.get(`/users?${params.toString()}`);
    setPatients(data.users);
  };

  useEffect(() => { loadPatients().catch(console.error); }, [search]);

  const deletePatient = async (id) => {
    if (!window.confirm('Delete this patient account?')) return;
    await API.delete(`/users/${id}`);
    setMessage('Patient deleted.');
    loadPatients();
  };

  return (
    <div className="page-wrap">
      <div className="page-header">
        <h1>Patients linked to your hospital</h1>
        <p>Only patients with appointments in your hospital appear here.</p>
      </div>

      {message && <div className="alert alert-info">{message}</div>}

      <div className="filters-bar">
        <div className="form-group" style={{ flex: 1 }}>
          <label>Search patients</label>
          <input className="form-control" placeholder="Name or email" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Joined</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {patients.map((patient) => (
                <tr key={patient._id}>
                  <td>{patient.name}</td>
                  <td>{patient.email}</td>
                  <td>{patient.phone || '-'}</td>
                  <td>{new Date(patient.createdAt).toLocaleDateString('en-IN')}</td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => deletePatient(patient._id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
