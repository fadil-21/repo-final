import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import API from '../utils/api';
import Icon from '../components/Icon';
import './BookAppointment.css';

const today = new Date().toISOString().slice(0, 10);

const renderHearts = (count) => '❤️'.repeat(Math.max(1, count || 0));

export default function BookAppointment() {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [symptoms, setSymptoms] = useState('');
  const [medications, setMedications] = useState('');
  const [allergies, setAllergies] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    API.get(`/doctors/${doctorId}`)
      .then((response) => setDoctor(response.data))
      .catch((err) => setError(err.response?.data?.message || 'Doctor not found'))
      .finally(() => setLoading(false));
  }, [doctorId]);

  const slotsByDate = useMemo(() => {
    if (!doctor?.availableSlots) return {};
    return doctor.availableSlots
      .filter((slot) => slot.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
      .reduce((result, slot) => {
        if (!result[slot.date]) result[slot.date] = [];
        result[slot.date].push(slot);
        return result;
      }, {});
  }, [doctor]);

  const handleBook = async () => {
    if (!selectedSlot) {
      setError('Please select an available timing first');
      return;
    }
    
    if (!symptoms.trim()) {
      setError('Please provide your main symptoms or concerns');
      return;
    }

    const compiledNotes = `Symptoms/Concerns: ${symptoms || 'None'}
Medications: ${medications || 'None'}
Allergies: ${allergies || 'None'}
Medical History: ${medicalHistory || 'None'}`;

    setSubmitting(true);
    setError('');
    try {
      await API.post('/appointments', {
        doctorId,
        date: selectedSlot.date,
        time: selectedSlot.time,
        notes: compiledNotes
      });
      navigate('/appointments');
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading-screen"><div className="pulse-loader"></div></div>;
  if (!doctor) return <div className="page-wrap"><div className="alert alert-error">{error || 'Doctor not found'}</div></div>;

  return (
    <div className="page-wrap">
      <button className="btn btn-secondary btn-sm" style={{ marginBottom: 20 }} onClick={() => navigate(-1)}>Back</button>

      <div className="book-layout">
        <div className="card" style={{ padding: 28 }}>
          <h2>Select an available consultation timing</h2>
          <p className="book-copy">Review the hospital, fee, ratings, and timing before confirming your booking.</p>

          {error && <div className="alert alert-error">{error}</div>}

          {Object.keys(slotsByDate).length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Icon name="calendar" size={30} /></div>
              <h3>No timings available</h3>
              <p>This doctor does not have any future timings right now.</p>
            </div>
          ) : (
            Object.entries(slotsByDate).map(([date, slots]) => (
              <div key={date} className="slot-date-group">
                <div className="slot-date-label">{date}</div>
                <div className="slots-grid">
                  {slots.map((slot) => (
                    <button
                      key={slot._id}
                      className={`slot-btn ${selectedSlot?._id === slot._id ? 'selected' : ''}`}
                      disabled={slot.isBooked}
                      onClick={() => setSelectedSlot(slot)}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}

          <div style={{ marginTop: '32px', marginBottom: '24px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Pre-Consultation Questionnaire</h3>
            <p style={{ color: 'var(--muted)', fontSize: '13px', marginBottom: '20px' }}>Please answer these questions so the doctor can review your case before the consultation.</p>
            
            <div className="form-group">
              <label>What are your main symptoms or concerns? <span style={{ color: 'var(--red)' }}>*</span></label>
              <textarea className="form-control" rows={3} placeholder="E.g., headache for 3 days, fever, stomach pain..." value={symptoms} onChange={(event) => setSymptoms(event.target.value)} required />
            </div>
            
            <div className="form-group">
              <label>Are you currently taking any medications?</label>
              <input className="form-control" placeholder="E.g., Paracetamol, Lisinopril, none" value={medications} onChange={(event) => setMedications(event.target.value)} />
            </div>
            
            <div className="form-group">
              <label>Do you have any drug or food allergies?</label>
              <input className="form-control" placeholder="E.g., Penicillin, Peanuts, none" value={allergies} onChange={(event) => setAllergies(event.target.value)} />
            </div>
            
            <div className="form-group">
              <label>Past medical history or surgeries</label>
              <textarea className="form-control" rows={2} placeholder="E.g., Appendectomy in 2015, Diabetes, none" value={medicalHistory} onChange={(event) => setMedicalHistory(event.target.value)} />
            </div>
          </div>

          <button className="btn btn-primary btn-lg auth-full" disabled={submitting || !selectedSlot} onClick={handleBook}>
            {submitting ? 'Confirming...' : `Book for Rs. ${doctor.consultationFee}`}
          </button>
        </div>

        <div className="card" style={{ padding: 24, position: 'sticky', top: 88 }}>
          <div className="doc-header">
            <div className="doc-avatar">{doctor.gender === 'male' ? '👨' : '👩'}</div>
            <div>
              <div className="doc-name">Dr. {doctor.name}</div>
              <div className="doc-spec">{doctor.specialization}</div>
              <div className="doc-helper">{doctor.doctorUserId}</div>
            </div>
          </div>

          <div className="book-meta">
            <div className="book-meta-row"><span>Hospital</span><strong>{doctor.hospitalId?.name}</strong></div>
            <div className="book-meta-row"><span>Address</span><strong>{doctor.hospitalId?.address}</strong></div>
            <div className="book-meta-row"><span>Pincode</span><strong>{doctor.hospitalId?.pincode}</strong></div>
            <div className="book-meta-row"><span>Consultation fee</span><strong>Rs. {doctor.consultationFee}</strong></div>
            <div className="book-meta-row"><span>Experience</span><strong>{doctor.experience} years</strong></div>
            <div className="book-meta-row"><span>Ratings</span><strong>{renderHearts(Math.round(doctor.averageRating || 0))} {(doctor.averageRating || 0).toFixed(1)}</strong></div>
          </div>

          {selectedSlot && (
            <div className="selected-summary">
              <div className="selected-info">
                <div className="selected-caption">Selected timing</div>
                <div style={{ fontWeight: 700 }}>{selectedSlot.date} · {selectedSlot.time}</div>
              </div>
            </div>
          )}

          <div className="review-preview">
            <strong>Patient feedback</strong>
            {doctor.reviews?.length ? (
              <p>"{doctor.reviews[doctor.reviews.length - 1].comment || 'Patients appreciate this doctor.'}"</p>
            ) : (
              <p>No patient comments yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
