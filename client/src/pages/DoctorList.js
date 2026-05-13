import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import Icon from '../components/Icon';
import './Dashboard.css';

const today = new Date().toISOString().slice(0, 10);

const renderHearts = (count) => '❤️'.repeat(Math.max(1, count || 0));

export default function DoctorList() {
  const [doctors, setDoctors] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', specialization: '', date: '', hospitalId: '' });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const fetchDoctors = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 9 });
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.set(key, value);
      });
      const { data } = await API.get(`/doctors?${params.toString()}`);
      setDoctors(data.doctors);
      setPagination({ page: data.page, pages: data.pages, total: data.total });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDoctors(1); }, [filters.search, filters.specialization, filters.date, filters.hospitalId]);

  useEffect(() => {
    Promise.all([
      API.get('/doctors/specializations'),
      API.get('/doctors/directory/hospitals')
    ]).then(([specializationResponse, hospitalResponse]) => {
      setSpecializations(specializationResponse.data);
      setHospitals(hospitalResponse.data);
    }).catch(console.error);
  }, []);

  return (
    <div className="page-wrap">
      <div className="page-header">
        <h1>Find doctors across hospitals</h1>
        <p>Compare hospitals, fees, timing availability, and heart-based patient ratings before you book.</p>
      </div>

      <div className="filters-bar">
        <div className="form-group" style={{ flex: 2 }}>
          <label>Search</label>
          <input className="form-control" placeholder="Doctor name, doctor ID, or specialization" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} />
        </div>
        <div className="form-group">
          <label>Hospital</label>
          <select className="form-control" value={filters.hospitalId} onChange={(event) => setFilters({ ...filters, hospitalId: event.target.value })}>
            <option value="">All hospitals</option>
            {hospitals.map((hospital) => <option key={hospital._id} value={hospital._id}>{hospital.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Specialization</label>
          <select className="form-control" value={filters.specialization} onChange={(event) => setFilters({ ...filters, specialization: event.target.value })}>
            <option value="">All</option>
            {specializations.map((specialization) => <option key={specialization}>{specialization}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Available date</label>
          <input className="form-control" type="date" min={today} value={filters.date} onChange={(event) => setFilters({ ...filters, date: event.target.value })} />
        </div>
      </div>

      <div className="result-caption">{pagination.total} doctor{pagination.total !== 1 ? 's' : ''} found</div>

      {loading ? (
        <div className="center-pad"><div className="pulse-loader"></div></div>
      ) : (
        <div className="doctor-grid">
          {doctors.map((doctor) => {
            const freeSlots = (doctor.availableSlots || []).filter((slot) => !slot.isBooked && slot.date >= today);
            return (
              <div key={doctor._id} className="doctor-card">
                <div className="doc-header">
                  <div className="doc-avatar">{doctor.gender === 'male' ? '👨' : '👩'}</div>
                  <div>
                    <div className="doc-name">Dr. {doctor.name}</div>
                    <div className="doc-spec">{doctor.specialization}</div>
                    <div className="doc-helper">{doctor.doctorUserId}</div>
                  </div>
                </div>

                <div className="doc-meta doc-meta-wrap">
                  <div className="doc-meta-item"><Icon name="hospital" size={14} /> {doctor.hospitalId?.name}</div>
                  <div className="doc-meta-item"><Icon name="money" size={14} /> Rs. {doctor.consultationFee}</div>
                  <div className="doc-meta-item"><Icon name="activity" size={14} /> {doctor.experience} yrs</div>
                </div>

                <div className="rating-strip">
                  <span>{renderHearts(Math.round(doctor.averageRating || 0))}</span>
                  <strong>{(doctor.averageRating || 0).toFixed(1)}</strong>
                  <small>{doctor.totalRatings || 0} reviews</small>
                </div>

                <div className="doc-slots">
                  <div className="doc-slots-label">{freeSlots.length} available timings</div>
                  <div className="slot-pills">
                    {freeSlots.slice(0, 4).map((slot) => (
                      <span key={slot._id} className="slot-pill">{slot.date} · {slot.time}</span>
                    ))}
                    {freeSlots.length === 0 && <span className="slot-pill booked">No free slots</span>}
                  </div>
                </div>

                <div className="review-preview">
                  <strong>Recent patient comments</strong>
                  {doctor.reviews?.length ? (
                    <p>"{doctor.reviews[doctor.reviews.length - 1].comment || 'Great consultation experience.'}"</p>
                  ) : (
                    <p>No reviews yet. Book the first appointment for this doctor.</p>
                  )}
                </div>

                <Link to={`/book/${doctor._id}`} className="btn btn-primary auth-full">Book Consultation</Link>
              </div>
            );
          })}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={pagination.page === 1} onClick={() => fetchDoctors(pagination.page - 1)}>Prev</button>
          {Array.from({ length: pagination.pages }, (_, index) => index + 1).map((page) => (
            <button key={page} className={`page-btn ${page === pagination.page ? 'active' : ''}`} onClick={() => fetchDoctors(page)}>{page}</button>
          ))}
          <button className="page-btn" disabled={pagination.page === pagination.pages} onClick={() => fetchDoctors(pagination.page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
