const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
  date: { type: String, required: true },   // "YYYY-MM-DD"
  time: { type: String, required: true },   // "HH:MM"
  status: { type: String, enum: ['pending', 'accepted', 'booked', 'cancelled', 'completed'], default: 'pending' },
  consultationFee: { type: Number, required: true },
  paymentStatus: { type: String, enum: ['paid', 'refunded'], default: 'paid' },
  notes: { type: String, default: '' },
  review: {
    rating: { type: Number, min: 1, max: 5 },
    comment: { type: String, default: '' },
    createdAt: { type: Date }
  },
  createdAt: { type: Date, default: Date.now }
});

// Prevent double booking
appointmentSchema.index({ doctorId: 1, date: 1, time: 1, status: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
