const { createRegistration } = require('../lib/supabase');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const childName = String(req.body?.childName || '').trim();
  const age = Number(req.body?.age);
  const wing = String(req.body?.wing || '').trim();
  const flatNumber = String(req.body?.flatNumber || '').trim();
  const whatsapp = String(req.body?.whatsapp || '').trim();
  if (!childName || childName.length > 100 || !Number.isInteger(age) || age < 1 || age > 12 || !wing || wing.length > 10 || !flatNumber || flatNumber.length > 20 || !/^[6-9]\d{9}$/.test(whatsapp)) {
    return res.status(400).json({ error: 'Please check the name, age, flat number and 10-digit mobile number.' });
  }
  try {
    const registration = await createRegistration({ childName, age, wing, flatNumber, whatsapp });
    return res.status(201).json(registration);
  } catch (error) {
    console.error(error.message);
    return res.status(503).json({ error: 'We could not save your registration right now. Please try again shortly.' });
  }
};
