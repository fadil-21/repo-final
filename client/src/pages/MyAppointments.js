import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import Icon from '../components/Icon';
import './Dashboard.css';

const renderHearts = (count) => '❤️'.repeat(count);

export default function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [message, setMessage] = useState('');
  const [reviewForm, setReviewForm] = useState({ appointmentId: '', rating: 5, comment: '' });

  const fetchAppointments = async (type) => {
    setLoading(true);
    try {
      const { data } = await API.get(`/appointments/my?type=${type}`);
      setAppointments(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAppointments(tab); }, [tab]);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this appointment?')) return;
    await API.put(`/appointments/${id}/cancel`);
    setMessage('Appointment cancelled.');
    fetchAppointments(tab);
  };

  const submitReview = async (event) => {
    event.preventDefault();
    await API.post(`/appointments/${reviewForm.appointmentId}/review`, {
      rating: reviewForm.rating,
      comment: reviewForm.comment
    });
    setReviewForm({ appointmentId: '', rating: 5, comment: '' });
    setMessage('Heart rating submitted.');
    fetchAppointments(tab);
  };

  return (
    <div className="page-wrap">
      <div className="page-header">
        <h1>My appointments</h1>
        <p>Track consultation fees, hospital details, booking status, and completed visit reviews.</p>
      </div>

      {message && <div className="alert alert-info">{message}</div>}

      <div className="tab-bar">
        {['upcoming', 'past', 'all'].map((item) => (
          <button key={item} className={`tab-btn ${tab === item ? 'active' : ''}`} onClick={() => setTab(item)}>
            {item}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="center-pad"><div className="pulse-loader"></div></div>
      ) : appointments.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon"><Icon name="calendar" size={30} /></div>
          <h3>No {tab} appointments</h3>
          <p>Your bookings will appear here after you confirm a doctor timing.</p>
          <Link to="/doctors" className="btn btn-primary" style={{ marginTop: 12 }}>Find doctors</Link>
        </div>
      ) : (
        <div className="appointment-stack">
          {appointments.map((appointment) => (
            <div key={appointment._id} className="card appt-card">
              <div className="appt-card-inner">
                <div className="appt-card-left">
                  <div className="appt-avatar">{appointment.doctorId?.name?.charAt(0)}</div>
                  <div>
                    <div className="appt-doctor">Dr. {appointment.doctorId?.name}</div>
                    <div className="appt-spec">{appointment.doctorId?.specialization}</div>
                    <div className="appt-subtext">{appointment.doctorId?.hospitalId?.name}</div>
                    {appointment.notes && <div className="appt-notes">"{appointment.notes}"</div>}
                  </div>
                </div>
                <div className="appt-card-right">
                  <div className="appt-card-time">
                    <div className="appt-date-big">{appointment.date}</div>
                    <div className="appt-time-big">{appointment.time}</div>
                  </div>
                  <div className="appt-card-actions">
                    <span className={`badge badge-${appointment.status}`}>{appointment.status}</span>
                    {['pending', 'accepted', 'booked'].includes(appointment.status) && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleCancel(appointment._id)}>Cancel</button>
                    )}
                  </div>
                </div>
              </div>
              <div className="appointment-detail-row">
                <span>Fee paid: <strong>Rs. {appointment.consultationFee}</strong></span>
                <span>Payment: <strong>{appointment.paymentStatus}</strong></span>
                <span>Doctor hearts: <strong>{renderHearts(Math.round(appointment.doctorId?.averageRating || 1))}</strong></span>
              </div>

              {appointment.status === 'completed' && !appointment.review?.rating && (
                <form className="review-form" onSubmit={submitReview}>
                  <input type="hidden" value={reviewForm.appointmentId} />
                  <div className="review-form-head">
                    <strong>Rate this doctor with hearts</strong>
                    <div className="heart-group">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          className={`heart-button ${reviewForm.appointmentId === appointment._id && reviewForm.rating >= value ? 'active' : ''}`}
                          onClick={() => setReviewForm({ ...reviewForm, appointmentId: appointment._id, rating: value })}
                        >
                          ❤️
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Share your experience"
                    value={reviewForm.appointmentId === appointment._id ? reviewForm.comment : ''}
                    onChange={(event) => setReviewForm({ appointmentId: appointment._id, rating: reviewForm.rating, comment: event.target.value })}
                  />
                  <button className="btn btn-primary btn-sm" style={{ marginTop: 10 }}>Submit Review</button>
                </form>
              )}

              {appointment.review?.rating && (
                <div className="review-form submitted">
                  <strong>Submitted review</strong>
                  <p>{renderHearts(appointment.review.rating)} {appointment.review.comment || 'No written comment provided.'}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
