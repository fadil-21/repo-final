const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const doctorRoutes = require('./routes/doctors');
const appointmentRoutes = require('./routes/appointments');
const userRoutes = require('./routes/users');
const assistantRoutes = require('./routes/assistant');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/assistant', assistantRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'OK', message: 'Server is running' }));

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/doctor_appointment';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    await seedAdmin();
    const PORT = process.env.PORT || 5000;
    const server = app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Stop the existing server process or use a different PORT.`);
        process.exit(1);
      }

      console.error('Server startup error:', err);
      process.exit(1);
    });
  })
  .catch((err) => console.error('MongoDB connection error:', err));

async function seedAdmin() {
  const bcrypt = require('bcryptjs');
  const User = require('./models/User');
  const Doctor = require('./models/Doctor');
  const Hospital = require('./models/Hospital');

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (!existingAdmin) {
    const hospital = await Hospital.create({
      name: 'NovaCare Central',
      address: '12 Skyline Avenue, Hyderabad',
      pincode: '500001',
      adminName: 'Central Admin',
      adminEmail: 'admin@novacare.com'
    });

    await User.create({
      name: 'Central Admin',
      email: 'admin@novacare.com',
      password: await bcrypt.hash('admin123', 10),
      role: 'admin',
      hospitalId: hospital._id
    });

    console.log('Seeded admin: admin@novacare.com / admin123');
  }

  const fallbackHospital = await Hospital.findOne();
  const doctors = await Doctor.find();
  for (const doctor of doctors) {
    if (doctor.userId) continue;
    if (!doctor.email || !doctor.name || !doctor.dateOfBirth || !doctor.gender) {
      console.warn(`Skipping legacy doctor record ${doctor._id} because required fields are missing.`);
      continue;
    }

    if (!doctor.hospitalId && fallbackHospital) {
      doctor.hospitalId = fallbackHospital._id;
    }
    if (!doctor.doctorUserId) {
      doctor.doctorUserId = `DOC-LEGACY-${String(doctor._id).slice(-6).toUpperCase()}`;
    }

    const existingDoctorUser = await User.findOne({ email: doctor.email });
    if (existingDoctorUser) {
      doctor.userId = existingDoctorUser._id;
      await doctor.save();
      continue;
    }

    const dobStr = new Date(doctor.dateOfBirth).toISOString().slice(0, 10);
    const [year, month, day] = dobStr.split('-');
    const defaultPassword = `${day}${month}${year}`;

    const user = await User.create({
      name: `Dr. ${doctor.name}`,
      email: doctor.email,
      password: await bcrypt.hash(defaultPassword, 10),
      role: 'doctor',
      phone: doctor.phone,
      dateOfBirth: doctor.dateOfBirth,
      gender: doctor.gender,
      hospitalId: doctor.hospitalId,
      doctorUserId: doctor.doctorUserId,
      doctorProfileId: doctor._id
    });

    doctor.userId = user._id;
    await doctor.save();
  }
}

module.exports = app;
