const express = require('express');
const Hospital = require('../models/Hospital');
const Doctor = require('../models/Doctor');

const router = express.Router();

const quickReplies = [
  'How do I book an appointment?',
  'Show hospital information',
  'What can the admin manage?',
  'Tell me about doctor ratings'
];

const buildFallbackReply = async (message) => {
  const text = String(message || '').toLowerCase();
  const hospitals = await Hospital.find().select('name address pincode').limit(5);
  const doctors = await Doctor.find({ isActive: true }).select('name specialization consultationFee').limit(5);

  if (text.includes('book') || text.includes('appointment')) {
    return {
      reply: 'Open Find Doctors, filter by hospital, specialization, or date, then choose a visible timing. The booking screen shows the doctor fee, hospital name, and available slots before you confirm.',
      suggestions: ['Find Doctors', 'My Appointments', 'What payment details do I see?']
    };
  }

  if (text.includes('hospital')) {
    const summary = hospitals.length
      ? hospitals.map((hospital) => `${hospital.name} (${hospital.pincode})`).join(', ')
      : 'No hospitals are registered yet.';
    return {
      reply: `This system supports multiple hospitals with isolated admins. Hospitals currently registered: ${summary}. Each admin only sees the doctors, appointments, patients, and analytics for their own hospital.`,
      suggestions: ['Register hospital admin', 'Find hospital specialists', 'Show hospital information']
    };
  }

  if (text.includes('rating') || text.includes('review') || text.includes('heart')) {
    return {
      reply: 'Patients can leave a heart-based rating after a completed visit. Doctor profiles show total hearts, average score, and written patient comments so other patients can judge quality before booking.',
      suggestions: ['Find top-rated doctors', 'How do reviews work?', 'Book a specialist']
    };
  }

  if (text.includes('doctor') || text.includes('specialist')) {
    const summary = doctors.length
      ? doctors.map((doctor) => `Dr. ${doctor.name} - ${doctor.specialization} - Rs. ${doctor.consultationFee}`).join('; ')
      : 'No active doctors are available right now.';
    return {
      reply: `You can search doctors by specialization, hospital, available timings, and ratings. A few active examples are: ${summary}.`,
      suggestions: ['Find doctors by hospital', 'What are consultation fees?', 'How do I book?']
    };
  }

  if (text.includes('admin')) {
    return {
      reply: 'Hospital admins can add doctors, assign default doctor credentials, manage slots, review patient appointments, and monitor doctor earnings with daily, monthly, and overall analytics for their own hospital only.',
      suggestions: ['Register hospital admin', 'Doctor analytics', 'Patient management']
    };
  }

  return {
    reply: 'I can help with hospital information, doctor search, booking steps, consultation fees, admin workflows, and heart-based doctor reviews. Ask anything about the healthcare platform and I will guide you.',
    suggestions: quickReplies
  };
};

const buildOpenAIReply = async (message) => {
  if (!process.env.OPENAI_API_KEY) return null;

  const hospitals = await Hospital.find().select('name address pincode').limit(10);
  const context = hospitals.map((hospital) => `${hospital.name}, ${hospital.address}, ${hospital.pincode}`).join('\n');

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
      temperature: 0.4,
      messages: [
        {
          role: 'system',
          content: `You are a hospital website assistant. Keep answers practical, polite, and concise. Do not diagnose or prescribe. For medical concerns, provide general guidance and suggest talking to a licensed clinician.\nHospitals:\n${context || 'No hospitals configured.'}`
        },
        { role: 'user', content: message }
      ]
    })
  });

  if (!response.ok) return null;
  const data = await response.json();
  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!reply) return null;

  return { reply, suggestions: quickReplies };
};

router.post('/chat', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: 'Message is required' });

    let payload = null;
    try {
      payload = await buildOpenAIReply(message);
    } catch {
      payload = null;
    }
    if (!payload) payload = await buildFallbackReply(message);

    res.json(payload);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
