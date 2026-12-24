const crypto = require('node:crypto');
const { getRegistrations, getSecretSantaDraw, getSecretSantaDrawHistory, createSecretSantaDraw, updateSecretSantaShareStatus, deleteSecretSantaDrawHistory, resetSecretSantaDraw, publicDatabaseError } = require('../../lib/supabase');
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
  return rows.map(row => ({ giverRegistrationId: row.giver_registration_id, token: row.token, recipientName: row.recipient_name, recipientWing: row.recipient_wing, recipientFlatNumber: row.recipient_flat_number, createdAt: row.created_at, sharedAt: row.shared_at }));
}

module.exports = async function handler(req, res) {
  if (!validSession(req)) return res.status(401).json({ error: 'Please sign in again.' });
  try {
    if (req.method === 'DELETE') {
      if (req.query?.historyId !== undefined) {
        const historyId = String(req.query.historyId).trim();
        if (!/^[1-9]\d*$/.test(historyId)) {
          return res.status(400).json({ error: 'Choose a valid previous draw history entry.' });
        }
        const deleted = await deleteSecretSantaDrawHistory(historyId);
        if (!deleted) return res.status(404).json({ error: 'This previous draw history entry was not found. Refresh the list and try again.' });
        return res.status(200).json({ deleted: true, historyId });
      }
      const history = await resetSecretSantaDraw();
      return res.status(200).json({ reset: true, history });
    }
    if (req.method === 'GET') {
      const [draw, history] = await Promise.all([getSecretSantaDraw(), getSecretSantaDrawHistory()]);
      return res.status(200).json({ draw: drawForAdmin(draw), history });
    }
    if (req.method === 'PATCH') {
      const giverRegistrationId = String(req.body?.giverRegistrationId || '').trim();
      const shared = req.body?.shared;
      if (!/^[1-9]\d*$/.test(giverRegistrationId) || typeof shared !== 'boolean') {
        return res.status(400).json({ error: 'Choose a valid child and sharing status.' });
      }
      const updated = await updateSecretSantaShareStatus(giverRegistrationId, shared ? new Date().toISOString() : null);
      if (!updated) return res.status(404).json({ error: 'This draw link was not found. Refresh the list and try again.' });
      return res.status(200).json({ giverRegistrationId: updated.giver_registration_id, sharedAt: updated.shared_at });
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
    return res.status(503).json({ error: publicDatabaseError(error, 'Could not complete the Secret Santa draw request. Please try again.') });
  }
};
