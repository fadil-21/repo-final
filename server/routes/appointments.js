const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { protect, adminOnly, patientOnly, doctorOnly } = require('../middleware/auth');
const { notifyPatient } = require('../utils/notifications');

const router = express.Router();

const activeStatuses = ['pending', 'accepted', 'booked'];

const getHospitalId = (user) => String(user.hospitalId?._id || user.hospitalId || '');

const populateAppointmentForNotification = async (appointment) => {
  await appointment.populate('patientId', 'name email phone');
  await appointment.populate('doctorId', 'name specialization');
  return appointment;
};

const getAssignedDoctor = async (user) => Doctor.findOne({ userId: user._id });

const ensureDoctorOwnsAppointment = async (user, appointment) => {
  const doctor = await getAssignedDoctor(user);
  if (!doctor || appointment.doctorId.toString() !== doctor._id.toString()) {
    const err = new Error('Not authorized');
    err.statusCode = 403;
    throw err;
  }
  return doctor;
};

router.post('/', protect, patientOnly, async (req, res) => {
  try {
    const { doctorId, date, time, notes } = req.body;
    const today = new Date().toISOString().split('T')[0];
    if (!doctorId || !date || !time) {
      return res.status(400).json({ message: 'Doctor, date, and time are required' });
    }
    if (date < today) return res.status(400).json({ message: 'Cannot book a past slot' });

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    if (!doctor.isActive) return res.status(400).json({ message: 'This doctor is not available for booking' });

    const slot = doctor.availableSlots.find((savedSlot) => savedSlot.date === date && savedSlot.time === time);
    if (!slot) return res.status(400).json({ message: 'This slot does not exist for the doctor' });

    if (slot.isBooked) {
      const nextSlot = doctor.availableSlots.find((savedSlot) => !savedSlot.isBooked && (savedSlot.date > date || (savedSlot.date === date && savedSlot.time > time)));
      return res.status(409).json({ message: 'Slot already booked', nextAvailable: nextSlot || null });
    }

    const patientConflict = await Appointment.findOne({
      patientId: req.user._id,
      date,
      time,
      status: { $in: activeStatuses }
    });
    if (patientConflict) return res.status(409).json({ message: 'You already have an appointment at this time' });

    const doctorConflict = await Appointment.findOne({
      doctorId,
      date,
      time,
      status: { $in: activeStatuses }
    });
    if (doctorConflict) return res.status(409).json({ message: 'Slot already booked' });

    slot.isBooked = true;
    await doctor.save();

    const appointment = await Appointment.create({
      patientId: req.user._id,
      doctorId,
      hospitalId: doctor.hospitalId,
      date,
      time,
      status: 'pending',
      consultationFee: doctor.consultationFee,
      paymentStatus: 'paid',
      notes: notes || ''
    });

    await appointment.populate({
      path: 'doctorId',
      select: 'name specialization consultationFee hospitalId',
      populate: { path: 'hospitalId', select: 'name address pincode' }
    });

    notifyPatient({
      appointment,
      patient: req.user,
      doctor,
      action: 'requested'
    }).catch((err) => console.error(err.message));

    res.status(201).json(appointment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/my', protect, patientOnly, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const { type = 'all' } = req.query;

    let query = { patientId: req.user._id };
    if (type === 'upcoming') query = { ...query, date: { $gte: today }, status: { $in: activeStatuses } };
    if (type === 'past') query = { ...query, $or: [{ date: { $lt: today } }, { status: { $in: ['cancelled', 'completed'] } }] };

    const appointments = await Appointment.find(query)
      .populate({
        path: 'doctorId',
        select: 'name specialization consultationFee phone hospitalId averageRating totalRatings',
        populate: { path: 'hospitalId', select: 'name address pincode' }
      })
      .sort({ date: 1, time: 1 });

    res.json(appointments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/doctor/my', protect, doctorOnly, async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id }).populate('hospitalId', 'name address pincode');
    if (!doctor) return res.status(404).json({ message: 'Doctor profile not found' });

    const { status, date } = req.query;
    const query = { doctorId: doctor._id };
    if (status) query.status = status;
    if (date) query.date = date;

    const appointments = await Appointment.find(query)
      .populate('patientId', 'name email phone')
      .populate({
        path: 'doctorId',
        select: 'name specialization consultationFee hospitalId',
        populate: { path: 'hospitalId', select: 'name address pincode' }
      })
      .sort({ date: 1, time: 1 });

    res.json({ doctor, appointments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const { status, date, page = 1, limit = 10 } = req.query;
    const query = { hospitalId: getHospitalId(req.user) };
    if (status) query.status = status;
    if (date) query.date = date;

    const total = await Appointment.countDocuments(query);
    const appointments = await Appointment.find(query)
      .populate('patientId', 'name email phone')
      .populate({
        path: 'doctorId',
        select: 'name specialization consultationFee hospitalId',
        populate: { path: 'hospitalId', select: 'name address pincode' }
      })
      .sort({ date: -1, time: -1 })
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    res.json({
      appointments,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit))
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/stats', protect, adminOnly, async (req, res) => {
  try {
    const hospitalId = getHospitalId(req.user);
    const doctorIds = await Doctor.find({ hospitalId }).distinct('_id');
    const patientIds = await Appointment.find({ hospitalId }).distinct('patientId');

    const totalPatients = await User.countDocuments({ _id: { $in: patientIds }, role: 'patient' });
    const totalDoctors = doctorIds.length;
    const totalAppointments = await Appointment.countDocuments({ hospitalId });
    const activeBookings = await Appointment.countDocuments({ hospitalId, status: { $in: activeStatuses } });
    const cancelledToday = await Appointment.countDocuments({
      hospitalId,
      status: 'cancelled',
      date: new Date().toISOString().split('T')[0]
    });

    const today = new Date().toISOString().slice(0, 10);
    const monthPrefix = today.slice(0, 7);

    const revenue = await Appointment.aggregate([
      {
        $match: {
          hospitalId,
          paymentStatus: 'paid',
          status: { $in: ['accepted', 'booked', 'completed'] }
        }
      },
      {
        $group: {
          _id: '$doctorId',
          overall: { $sum: '$consultationFee' },
          daily: {
            $sum: {
              $cond: [{ $eq: ['$date', today] }, '$consultationFee', 0]
            }
          },
          monthly: {
            $sum: {
              $cond: [{ $regexMatch: { input: '$date', regex: `^${monthPrefix}` } }, '$consultationFee', 0]
            }
          }
        }
      }
    ]);

    const doctors = await Doctor.find({ hospitalId }).select('name specialization doctorUserId averageRating totalRatings');
    const revenueByDoctor = doctors.map((doctor) => {
      const matched = revenue.find((item) => item._id.toString() === doctor._id.toString());
      return {
        _id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
        doctorUserId: doctor.doctorUserId,
        averageRating: doctor.averageRating,
        totalRatings: doctor.totalRatings,
        daily: matched?.daily || 0,
        monthly: matched?.monthly || 0,
        overall: matched?.overall || 0
      };
    });

    res.json({
      totalPatients,
      totalDoctors,
      totalAppointments,
      activeBookings,
      cancelledToday,
      revenueByDoctor
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id/accept', protect, doctorOnly, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    await ensureDoctorOwnsAppointment(req.user, appointment);
    if (appointment.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending appointments can be accepted' });
    }

    appointment.status = 'accepted';
    await appointment.save();
    await populateAppointmentForNotification(appointment);

    notifyPatient({
      appointment,
      patient: appointment.patientId,
      doctor: appointment.doctorId,
      action: 'accepted'
    }).catch((err) => console.error(err.message));

    res.json(appointment);
  } catch (err) {
    res.status(err.statusCode || 500).json({ message: err.message });
  }
});

router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    if (req.user.role === 'patient' && appointment.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    if (req.user.role === 'doctor') {
      await ensureDoctorOwnsAppointment(req.user, appointment);
    }
    if (req.user.role === 'admin' && appointment.hospitalId.toString() !== getHospitalId(req.user)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    appointment.status = 'cancelled';
    appointment.paymentStatus = 'refunded';
    await appointment.save();

    const doctor = await Doctor.findById(appointment.doctorId);
    if (doctor) {
      const slot = doctor.availableSlots.find((savedSlot) => savedSlot.date === appointment.date && savedSlot.time === appointment.time);
      if (slot) {
        slot.isBooked = false;
        await doctor.save();
      }
    }

    await populateAppointmentForNotification(appointment);
    notifyPatient({
      appointment,
      patient: appointment.patientId,
      doctor: appointment.doctorId,
      action: 'cancelled'
    }).catch((err) => console.error(err.message));

    res.json(appointment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id/complete', protect, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });

    if (req.user.role === 'patient') {
      return res.status(403).json({ message: 'Admin or doctor access only' });
    }
    if (req.user.role === 'doctor') {
      await ensureDoctorOwnsAppointment(req.user, appointment);
    }
    if (req.user.role === 'admin' && appointment.hospitalId.toString() !== getHospitalId(req.user)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    appointment.status = 'completed';
    await appointment.save();
    await appointment.populate('patientId', 'name email phone');
    await appointment.populate('doctorId', 'name');

    notifyPatient({
      appointment,
      patient: appointment.patientId,
      doctor: appointment.doctorId,
      action: 'completed'
    }).catch((err) => console.error(err.message));

    res.json(appointment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:id/review', protect, patientOnly, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    if (appointment.patientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    if (appointment.status !== 'completed') {
      return res.status(400).json({ message: 'You can only review completed appointments' });
    }
    if (appointment.review?.rating) {
      return res.status(400).json({ message: 'Review already submitted for this appointment' });
    }

    const numericRating = Number(rating);
    if (numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5 hearts' });
    }

    appointment.review = {
      rating: numericRating,
      comment: comment || '',
      createdAt: new Date()
    };
    await appointment.save();

    const doctor = await Doctor.findById(appointment.doctorId);
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });

    doctor.reviews.push({
      appointmentId: appointment._id,
      patientId: req.user._id,
      patientName: req.user.name,
      rating: numericRating,
      comment: comment || ''
    });
    doctor.totalRatings = doctor.reviews.length;
    doctor.averageRating = doctor.reviews.reduce((sum, review) => sum + review.rating, 0) / doctor.totalRatings;
    await doctor.save();

    res.status(201).json({ message: 'Review submitted', doctor });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
