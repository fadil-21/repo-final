const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Hospital = require('../models/Hospital');

const router = express.Router();

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '7d' });

const buildAuthResponse = async (user) => {
  const populatedUser = await User.findById(user._id).select('-password').populate('hospitalId', 'name address pincode');
  let doctorProfile = null;

  if (populatedUser.role === 'doctor') {
    doctorProfile = await Doctor.findOne({ userId: populatedUser._id }).populate('hospitalId', 'name address pincode');
    if (!doctorProfile) throw new Error('Doctor profile not found');
  }

  return {
    _id: populatedUser._id,
    name: populatedUser.name,
    email: populatedUser.email,
    role: populatedUser.role,
    phone: populatedUser.phone,
    hospital: populatedUser.hospitalId || doctorProfile?.hospitalId || null,
    doctorId: doctorProfile?._id || populatedUser.doctorProfileId || null,
    doctorUserId: populatedUser.doctorUserId || doctorProfile?.doctorUserId || null,
    token: generateToken(populatedUser._id)
  };
};

const formatDobPassword = (dob) => {
  const dateStr = new Date(dob).toISOString().slice(0, 10);
  const [year, month, day] = dateStr.split('-');
  return `${day}${month}${year}`;
};

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, dateOfBirth, gender } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const exists = await User.findOne({ email: String(email).toLowerCase() });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: String(email).toLowerCase(),
      password: hashed,
      role: 'patient',
      phone: phone || '',
      dateOfBirth: dateOfBirth || null,
      gender: gender || 'other'
    });

    res.status(201).json(await buildAuthResponse(user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/admin/register', async (req, res) => {
  try {
    const { hospitalName, hospitalAddress, pincode, adminName, email, password } = req.body;
    if (!hospitalName || !hospitalAddress || !pincode || !adminName || !email || !password) {
      return res.status(400).json({ message: 'All registration fields are required' });
    }

    const normalizedEmail = String(email).toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) return res.status(400).json({ message: 'Email already registered' });

    const hospital = await Hospital.create({
      name: hospitalName,
      address: hospitalAddress,
      pincode,
      adminName,
      adminEmail: normalizedEmail
    });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: adminName,
      email: normalizedEmail,
      password: hashed,
      role: 'admin',
      hospitalId: hospital._id
    });

    res.status(201).json(await buildAuthResponse(user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    let user;
    if (role === 'doctor') {
      user = await User.findOne({ doctorUserId: email });
    } else {
      user = await User.findOne({ email: String(email).toLowerCase() });
    }
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });

    if (role && user.role !== role) {
      return res.status(403).json({ message: `Please use the ${user.role} login` });
    }

    res.json(await buildAuthResponse(user));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/doctor/reset-password', async (req, res) => {
  try {
    const { doctorUserId, dateOfBirth, newPassword } = req.body;
    if (!doctorUserId || !dateOfBirth || !newPassword) {
      return res.status(400).json({ message: 'Doctor user ID, DOB, and new password are required' });
    }

    const doctor = await Doctor.findOne({ doctorUserId });
    if (!doctor) return res.status(404).json({ message: 'Doctor profile not found' });

    const expectedDob = new Date(doctor.dateOfBirth).toISOString().slice(0, 10);
    if (expectedDob !== dateOfBirth) {
      return res.status(400).json({ message: 'DOB verification failed' });
    }

    const doctorUser = await User.findById(doctor.userId);
    if (!doctorUser) return res.status(404).json({ message: 'Doctor login account not found' });

    doctorUser.password = await bcrypt.hash(newPassword, 10);
    await doctorUser.save();

    res.json({
      message: 'Password reset successful',
      defaultPasswordHint: formatDobPassword(doctor.dateOfBirth)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
