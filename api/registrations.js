const { createRegistration, findDuplicateRegistration, publicDatabaseError } = require('../lib/supabase');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const childName = String(req.body?.childName || '').trim();
  const age = Number(req.body?.age);
  const wing = String(req.body?.wing || '').trim().toUpperCase();
  const flatNumber = String(req.body?.flatNumber || '').trim();
  const whatsapp = String(req.body?.whatsapp || '').trim();
  if (!childName || childName.length > 100 || !Number.isInteger(age) || age < 1 || age > 12 || !/^[A-Z]$/.test(wing) || !/^\d{4}$/.test(flatNumber) || !/^[6-9]\d{9}$/.test(whatsapp)) {
    return res.status(400).json({ error: 'Enter a child name, age 1–12, one-letter wing, 4-digit flat number and valid 10-digit mobile number.' });
  }
  try {
    const duplicate = await findDuplicateRegistration({ childName, age, wing, flatNumber, whatsapp });
    if (duplicate) {
      return res.status(409).json({
        duplicate: true,
        error: 'This child is already registered for the Secret Santa event.'
      });
    }
    const registration = await createRegistration({ childName, age, wing, flatNumber, whatsapp });
    return res.status(201).json(registration);
  } catch (error) {
    console.error(error.message);
    if (/duplicate|23505|unique/i.test(error?.databaseDetail || '')) {
      return res.status(409).json({
        duplicate: true,
        error: 'This child is already registered for the Secret Santa event.'
      });
    }
    return res.status(503).json({ error: publicDatabaseError(error, 'We could not save your registration right now. Please try again shortly.') });
  }
};
