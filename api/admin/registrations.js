const { createRegistration, updateRegistration, deleteRegistration, getRegistrations, getSecretSantaDraw, publicDatabaseError } = require('../../lib/supabase');
const { validSession } = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  if (!validSession(req)) return res.status(401).json({ error: 'Please sign in again.' });
  try {
    if (req.method === 'GET') {
      const registrations = await getRegistrations();
      return res.status(200).json({ registrations });
    }
    if (!['DELETE', 'POST', 'PATCH'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed.' });
    if ((await getSecretSantaDraw()).length) {
      return res.status(409).json({ error: 'Reset the current Secret Santa draw before changing the guest list. Previously shared links will stop working.' });
    }
    if (req.method === 'DELETE') {
      const id = Number(req.body?.id);
      if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid child record.' });
      const deleted = await deleteRegistration(id);
      if (!deleted) return res.status(404).json({ error: 'This child record was not found. Refresh the list and try again.' });
      return res.status(200).json({ deleted: true });
    }
    const childName = String(req.body?.childName || '').trim();
    const age = Number(req.body?.age);
    const wing = String(req.body?.wing || '').trim().toUpperCase();
    const flatNumber = String(req.body?.flatNumber || '').trim();
    const whatsapp = String(req.body?.whatsapp || '').trim();
    if (!childName || childName.length > 100 || !Number.isInteger(age) || age < 1 || age > 12 || !/^[A-Z]$/.test(wing) || !/^\d{4}$/.test(flatNumber) || !/^[6-9]\d{9}$/.test(whatsapp)) {
      return res.status(400).json({ error: 'Enter a child name, age 1–12, one-letter wing, 4-digit flat number and valid 10-digit mobile number.' });
    }
    if (req.method === 'POST') {
      const registration = await createRegistration({ childName, age, wing, flatNumber, whatsapp });
      return res.status(201).json(registration);
    }
    if (req.method === 'PATCH') {
      const id = Number(req.body?.id);
      if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid child record.' });
      const registration = await updateRegistration(id, { childName, age, wing, flatNumber, whatsapp });
      if (!registration) return res.status(404).json({ error: 'This child record was not found. Refresh the list and try again.' });
      return res.status(200).json(registration);
    }
  } catch (error) {
    console.error(error.message);
    return res.status(503).json({ error: publicDatabaseError(error, 'Could not load registrations. Please try again.') });
  }
};
