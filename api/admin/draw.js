const crypto = require('node:crypto');
const { getRegistrations, getSecretSantaDraw, createSecretSantaDraw, deleteSecretSantaDraw, publicDatabaseError } = require('../../lib/supabase');
const { validSession } = require('../../lib/admin-auth');

function randomDerangement(registrations) {
  // Sattolo's algorithm creates one randomized cycle, so nobody receives their own name.
  const receivers = [...registrations];
  for (let i = receivers.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i);
    [receivers[i], receivers[j]] = [receivers[j], receivers[i]];
  }
  return receivers;
}

function drawForAdmin(rows) {
  return rows.map(row => ({ giverRegistrationId: row.giver_registration_id, token: row.token, recipientName: row.recipient_name, recipientWing: row.recipient_wing, recipientFlatNumber: row.recipient_flat_number, createdAt: row.created_at }));
}

module.exports = async function handler(req, res) {
  if (!validSession(req)) return res.status(401).json({ error: 'Please sign in again.' });
  try {
    if (req.method === 'DELETE') {
      await deleteSecretSantaDraw();
      return res.status(200).json({ reset: true });
    }
    if (req.method === 'GET') {
      return res.status(200).json({ draw: drawForAdmin(await getSecretSantaDraw()) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
    const existing = await getSecretSantaDraw();
    if (existing.length) return res.status(409).json({ error: 'A draw already exists. Reset the current draw before generating a new one.', draw: drawForAdmin(existing) });
    const registrations = await getRegistrations();
    if (registrations.length < 2) return res.status(400).json({ error: 'At least two children must be registered before you can create a draw.' });
    const receivers = randomDerangement(registrations);
    const assignments = registrations.map((giver, index) => ({
      giverId: giver.id,
      token: crypto.randomBytes(32).toString('hex'),
      recipientName: receivers[index].childName,
      recipientWing: receivers[index].wing,
      recipientFlatNumber: receivers[index].flatNumber
    }));
    const draw = await createSecretSantaDraw(assignments);
    return res.status(201).json({ draw: drawForAdmin(draw) });
  } catch (error) {
    console.error(error.message);
    return res.status(503).json({ error: publicDatabaseError(error, 'Could not create or load the Secret Santa draw. Please check the draw table setup.') });
  }
};
