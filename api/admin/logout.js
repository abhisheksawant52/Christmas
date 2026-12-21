const { clearSessionCookie } = require('../../lib/admin-auth');

module.exports = function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  return res.setHeader('Set-Cookie', clearSessionCookie()).status(200).json({ ok: true });
};
