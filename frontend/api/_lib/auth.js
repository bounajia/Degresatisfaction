// Jetons de connexion (JWT HS256) signés avec JWT_SECRET, valables 24 h comme dans le backend Java.
import crypto from 'node:crypto';

const EXPIRATION_S = 24 * 60 * 60;

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) {
    throw Object.assign(new Error('JWT_SECRET manquant ou trop court (32 caractères minimum)'),
      { apiStatus: 500, apiCode: 'SERVER_CONFIG' });
  }
  return s;
}

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const sign = (data) => crypto.createHmac('sha256', secret()).update(data).digest('base64url');

export function createToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ sub: user.username, role: user.role, iat: now, exp: now + EXPIRATION_S }));
  return `${head}.${body}.${sign(`${head}.${body}`)}`;
}

/** Renvoie l'email (sub) d'un jeton valide, sinon null. */
export function verifyToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const expected = Buffer.from(sign(`${parts[0]}.${parts[1]}`));
  const given = Buffer.from(parts[2]);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const head = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
    const body = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    if (head.alg !== 'HS256' || typeof body.sub !== 'string') return null;
    if (typeof body.exp !== 'number' || body.exp < Date.now() / 1000) return null;
    return body.sub;
  } catch {
    return null;
  }
}
