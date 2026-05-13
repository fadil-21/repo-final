const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/doctor_appointment';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    const doctors = await User.find({ role: 'doctor' });
    let updated = 0;

    for (const doctor of doctors) {
      if (doctor.dateOfBirth) {
        const dobStr = new Date(doctor.dateOfBirth).toISOString().slice(0, 10);
        const [year, month, day] = dobStr.split('-');
        const defaultPassword = `${day}${month}${year}`;
        
        doctor.password = await bcrypt.hash(defaultPassword, 10);
        await doctor.save();
        updated++;
        console.log(`Updated password for ${doctor.name} (${doctor.doctorUserId}) to ${defaultPassword}`);
      }
    }

    console.log(`Successfully updated passwords for ${updated} doctors.`);
    process.exit(0);
  })
  .catch((err) => {
    console.error('Error:', err);
    process.exit(1);
  });
