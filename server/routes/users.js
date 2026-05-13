const express = require('express');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

const getHospitalId = (user) => String(user.hospitalId?._id || user.hospitalId || '');

router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const patientIds = await Appointment.find({ hospitalId: getHospitalId(req.user) }).distinct('patientId');
    const query = { role: 'patient', _id: { $in: patientIds } };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select('-password')
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    res.json({ users, total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const patientIds = await Appointment.find({ hospitalId: getHospitalId(req.user) }).distinct('patientId');
    if (!patientIds.some((id) => id.toString() === req.params.id)) {
      return res.status(403).json({ message: 'This patient is not part of your hospital records' });
    }

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
