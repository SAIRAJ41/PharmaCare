import crypto from 'crypto';
import { promisify } from 'util';
import { AppError } from './errors.js';

const scrypt = promisify(crypto.scrypt);
const TTL_MS = 8 * 60 * 60 * 1000; // tokens valid 8 hours
const secret = () => process.env.AUTH_SECRET || 'pharmacare-dev-secret';
const b64 = (s) => Buffer.from(s).toString('base64url');

// ---------- Passwords: scrypt + random salt, stored as "salt:hash" ----------
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, 64);
  return `${salt}:${hash.toString('hex')}`;
}

// false (never throws) for a wrong password or a malformed stored value
export async function checkPassword(password, stored) {
  const [salt, hex] = String(stored || '').split(':');
  if (!salt || !hex || !/^[0-9a-f]+$/i.test(hex)) return false;
  const expected = Buffer.from(hex, 'hex');
  const actual = await scrypt(String(password), salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

// Constant-time string compare (used for the admin credentials)
export function safeEqual(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

// ---------- Tokens: base64url(payload).HMAC-SHA256 signature ----------
const sign = (data) => crypto.createHmac('sha256', secret()).update(data).digest('base64url');

export function signToken(role, id = null) {
  const body = b64(JSON.stringify({ role, id, exp: Date.now() + TTL_MS }));
  return `${body}.${sign(body)}`;
}

// Returns payload, or null if the token is missing, tampered with or expired
export function verifyToken(token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(body));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
}

// Customer fields safe to send to the client (never password_hash) + a signed token
export const publicCustomer = (c) => ({ customer_id: c.customer_id, name: c.name, phone: c.phone, email: c.email });
export const customerSession = (c) => ({ token: signToken('customer', c.customer_id), user: publicCustomer(c) });

const bearer = (req) => verifyToken((req.headers.authorization || '').replace(/^Bearer /, ''));

// ---------- Middlewares ----------
export function requireAdmin(req, _res, next) {
  if (bearer(req)?.role !== 'admin') return next(new AppError(401, 'Please log in as admin'));
  next();
}

export function requireCustomer(req, _res, next) {
  const p = bearer(req);
  if (p?.role !== 'customer') return next(new AppError(401, 'Please log in to continue'));
  req.customerId = p.id; // routes use this, never an id from the URL/body
  next();
}
