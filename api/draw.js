const { getDrawByToken } = require('../lib/supabase');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  const token = String(req.query?.token || '').trim();
  if (!/^[a-f0-9]{64}$/.test(token)) return res.status(404).json({ error: 'This Secret Santa link is not valid.' });
  try {
    const draw = await getDrawByToken(token);
    if (!draw) return res.status(404).json({ error: 'This Secret Santa link is not valid. Please ask your parent or guardian to contact the Cultural Team.' });
    res.setHeader('Cache-Control', 'no-store, private');
    return res.status(200).json({ recipientName: draw.recipient_name, age: draw.recipient_age, wing: draw.recipient_wing, flatNumber: draw.recipient_flat_number });
  } catch (error) {
    console.error(error.message);
    return res.status(503).json({ error: 'We could not open this Secret Santa chit right now. Please try again shortly.' });
  }
};
