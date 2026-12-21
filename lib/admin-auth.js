const crypto = require('node:crypto');

const cookieName = 'christmas_admin';
const sessionSeconds = 8 * 60 * 60;

function sign(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

function safeEqual(a, b) {
  const left = crypto.createHash('sha256').update(a).digest();
  const right = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(left, right);
}

function cookieValue(req) {
  const cookie = req.headers.cookie || '';
  return cookie.match(new RegExp(`(?:^|;\\s*)${cookieName}=([^;]+)`))?.[1];
}

function validSession(req) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const value = cookieValue(req);
  if (!value) return false;
  const [expiryText, nonce, signature] = value.split('.');
  const expiry = Number(expiryText);
  if (!Number.isFinite(expiry) || expiry < Date.now() || !nonce || !signature) return false;
  return safeEqual(signature, sign(`${expiryText}.${nonce}`, password));
}

function sessionCookie() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) throw new Error('ADMIN_PASSWORD is not set.');
  const expiryText = String(Date.now() + sessionSeconds * 1000);
  const nonce = crypto.randomBytes(24).toString('base64url');
  const payload = `${expiryText}.${nonce}`;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${cookieName}=${payload}.${sign(payload, password)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionSeconds}${secure}`;
}

function clearSessionCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`;
}

module.exports = { cookieName, safeEqual, validSession, sessionCookie, clearSessionCookie };
