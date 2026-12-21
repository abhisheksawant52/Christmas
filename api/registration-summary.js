const { getRegistrations, publicDatabaseError } = require('../lib/supabase');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  try {
    const registrations = await getRegistrations();
    return res.status(200).json({
      registrations: registrations.map(item => ({ childName: item.childName }))
    });
  } catch (error) {
    console.error(error.message);
    return res.status(503).json({
      error: publicDatabaseError(error, 'Could not load the registration list. Please try again shortly.')
    });
  }
};
