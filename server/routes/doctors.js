const express = require('express');
const bcrypt = require('bcryptjs');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Hospital = require('../models/Hospital');
const Appointment = require('../models/Appointment');
const { protect, adminOnly, doctorOnly } = require('../middleware/auth');

const router = express.Router();

const getCleanFutureSlots = (slots = []) => {
  const today = new Date().toISOString().split('T')[0];
  return slots.filter((slot) => slot.date && slot.time && slot.date >= today);
};

const addSlotsToDoctor = async (doctor, slots) => {
  const cleanSlots = getCleanFutureSlots(slots);
  if (!cleanSlots.length) {
    const err = new Error('Add at least one future slot');
    err.statusCode = 400;
    throw err;
  }

  let added = 0;
  for (const slot of cleanSlots) {
    const exists = doctor.availableSlots.some((savedSlot) => savedSlot.date === slot.date && savedSlot.time === slot.time);
    if (!exists) {
      doctor.availableSlots.push({ date: slot.date, time: slot.time, isBooked: false });
      added += 1;
    }
  }

  await doctor.save();
  return { doctor, added };
};

const buildDoctorUserId = async () => {
  const lastDoctor = await Doctor.findOne({ doctorUserId: /^DOC-/ }).sort({ doctorUserId: -1 });
  if (!lastDoctor || !lastDoctor.doctorUserId) {
    return 'DOC-0001';
  }
  const lastIdNum = parseInt(lastDoctor.doctorUserId.split('-')[1], 10);
  return `DOC-${String(lastIdNum + 1).padStart(4, '0')}`;
};

const formatDobPassword = (dob) => {
  const dateStr = new Date(dob).toISOString().slice(0, 10);
  const [year, month, day] = dateStr.split('-');
  return `${day}${month}${year}`;
};

const getHospitalId = (user) => String(user.hospitalId?._id || user.hospitalId || '');

router.get('/specializations', async (req, res) => {
  try {
    const specializations = await Doctor.distinct('specialization');
    res.json(specializations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/directory/hospitals', async (req, res) => {
  try {
    const hospitals = await Hospital.find().sort({ name: 1 });
    res.json(hospitals);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/admin/list', protect, adminOnly, async (req, res) => {
  try {
    const doctors = await Doctor.find({ hospitalId: getHospitalId(req.user) }).sort({ createdAt: -1 });
    res.json(doctors);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/me', protect, doctorOnly, async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id }).populate('hospitalId', 'name address pincode');
    if (!doctor) return res.status(404).json({ message: 'Doctor profile not found' });

    const today = new Date().toISOString().slice(0, 10);
    const monthPrefix = today.slice(0, 7);

    const earnings = await Appointment.aggregate([
      {
        $match: {
          doctorId: doctor._id,
          paymentStatus: 'paid',
          status: { $in: ['accepted', 'booked', 'completed'] }
        }
      },
      {
        $group: {
          _id: null,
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

    res.json({
      doctor,
      earnings: earnings[0] || { daily: 0, monthly: 0, overall: 0 }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/me/slots', protect, doctorOnly, async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) return res.status(404).json({ message: 'Doctor profile not found' });
    const result = await addSlotsToDoctor(doctor, req.body.slots);
    res.json(result.doctor);
  } catch (err) {
    res.status(err.statusCode || 400).json({ message: err.message });
  }
});

router.delete('/me/slots/:slotId', protect, doctorOnly, async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) return res.status(404).json({ message: 'Doctor profile not found' });

    const slot = doctor.availableSlots.id(req.params.slotId);
    if (!slot) return res.status(404).json({ message: 'Slot not found' });
    if (slot.isBooked) return res.status(400).json({ message: 'Booked slots cannot be deleted' });

    doctor.availableSlots = doctor.availableSlots.filter((savedSlot) => savedSlot._id.toString() !== req.params.slotId);
    await doctor.save();
    res.json(doctor);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const { specialization, date, search, page = 1, limit = 9, isActive, hospitalId } = req.query;
    const query = { isActive: true };

    if (isActive === 'all') delete query.isActive;
    if (isActive === 'false') query.isActive = false;
    if (specialization) query.specialization = { $regex: specialization, $options: 'i' };
    if (hospitalId) query.hospitalId = hospitalId;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { specialization: { $regex: search, $options: 'i' } },
        { doctorUserId: { $regex: search, $options: 'i' } }
      ];
    }
    if (date) query.availableSlots = { $elemMatch: { date, isBooked: false } };

    const total = await Doctor.countDocuments(query);
    const doctors = await Doctor.find(query)
      .populate('hospitalId', 'name address pincode')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .sort({ averageRating: -1, createdAt: -1 });

    res.json({
      doctors,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit))
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id).populate('hospitalId', 'name address pincode');
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    res.json(doctor);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { name, dateOfBirth, gender, specialization, experience, consultationFee, phone, email } = req.body;
    if (!name || !dateOfBirth || !gender || !specialization || !email) {
      return res.status(400).json({ message: 'All required doctor fields must be provided' });
    }

    const normalizedEmail = String(email).toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) return res.status(400).json({ message: 'A user with this email already exists' });

    const doctorUserId = await buildDoctorUserId();
    const defaultPassword = formatDobPassword(dateOfBirth);
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    const user = await User.create({
      name: `Dr. ${name}`,
      email: normalizedEmail,
      password: hashedPassword,
      role: 'doctor',
      phone: phone || '',
      dateOfBirth,
      gender,
      hospitalId: getHospitalId(req.user),
      doctorUserId
    });

    try {
      const doctor = await Doctor.create({
        hospitalId: getHospitalId(req.user),
        userId: user._id,
        doctorUserId,
        name,
        dateOfBirth,
        gender,
        specialization,
        experience: Number(experience || 0),
        consultationFee: Number(consultationFee || 0),
        phone: phone || '',
        email: normalizedEmail
      });
      user.doctorProfileId = doctor._id;
      await user.save();

      res.status(201).json({
        doctor,
        credentials: {
          doctorUserId,
          defaultPassword
        }
      });
    } catch (err) {
      await User.findByIdAndDelete(user._id);
      throw err;
    }
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    if (doctor.hospitalId.toString() !== getHospitalId(req.user)) {
      return res.status(403).json({ message: 'Not authorized for this hospital doctor' });
    }

    const update = {
      ...req.body,
      experience: Number(req.body.experience || 0),
      consultationFee: Number(req.body.consultationFee || 0)
    };

    if (update.email && update.email !== doctor.email) {
      const emailExists = await User.findOne({ email: String(update.email).toLowerCase() });
      if (emailExists) return res.status(400).json({ message: 'A user with this email already exists' });
      update.email = String(update.email).toLowerCase();
    }

    const updatedDoctor = await Doctor.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    await User.findByIdAndUpdate(doctor.userId, {
      name: `Dr. ${updatedDoctor.name}`,
      email: updatedDoctor.email,
      phone: updatedDoctor.phone,
      dateOfBirth: updatedDoctor.dateOfBirth,
      gender: updatedDoctor.gender
    }, { runValidators: true });

    res.json(updatedDoctor);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    if (doctor.hospitalId.toString() !== getHospitalId(req.user)) {
      return res.status(403).json({ message: 'Not authorized for this hospital doctor' });
    }

    await Doctor.findByIdAndDelete(req.params.id);
    await User.findByIdAndDelete(doctor.userId);
    res.json({ message: 'Doctor deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:id/slots', protect, adminOnly, async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    if (doctor.hospitalId.toString() !== getHospitalId(req.user)) {
      return res.status(403).json({ message: 'Not authorized for this hospital doctor' });
    }

    await addSlotsToDoctor(doctor, req.body.slots);
    res.json(doctor);
  } catch (err) {
    res.status(err.statusCode || 400).json({ message: err.message });
  }
});

router.delete('/:id/slots/:slotId', protect, adminOnly, async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    if (doctor.hospitalId.toString() !== getHospitalId(req.user)) {
      return res.status(403).json({ message: 'Not authorized for this hospital doctor' });
    }

    doctor.availableSlots = doctor.availableSlots.filter((slot) => slot._id.toString() !== req.params.slotId);
    await doctor.save();
    res.json(doctor);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
