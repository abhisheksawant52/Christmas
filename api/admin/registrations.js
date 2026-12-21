const { getRegistrations } = require('../../lib/supabase');
const { validSession } = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  if (!validSession(req)) return res.status(401).json({ error: 'Please sign in again.' });
  try {
    const registrations = await getRegistrations();
    return res.status(200).json({ registrations });
  } catch (error) {
    console.error(error.message);
    return res.status(503).json({ error: 'Could not load registrations. Please try again.' });
  }
};
