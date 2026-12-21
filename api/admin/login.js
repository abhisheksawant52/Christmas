const { safeEqual, sessionCookie } = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword || !safeEqual(String(req.body?.password || ''), configuredPassword)) {
    return res.status(401).json({ error: 'Password did not match.' });
  }
  return res.setHeader('Set-Cookie', sessionCookie()).status(200).json({ ok: true });
};
