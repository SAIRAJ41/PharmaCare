import { Router } from 'express';
import { pool } from '../db.js';
import { wrap, AppError } from '../errors.js';
import { safeEqual, signToken, checkPassword, customerSession } from '../auth.js';

const r = Router();
// Same message for every wrong login (never reveals whether the admin username exists)
const invalid = () => new AppError(401, 'Invalid credentials');

// One login for everyone: admin username (from .env, no table) OR customer phone/email
r.post('/login', wrap(async (req, res) => {
  const id = String(req.body.identifier || '').trim();
  const password = String(req.body.password || '');
  const fields = {};
  if (!id) fields.identifier = 'Phone number or email is required';
  if (!password) fields.password = 'Password is required';
  if (Object.keys(fields).length) throw new AppError(400, Object.values(fields)[0], fields);

  // Admin: single hard-coded account
  if (safeEqual(id, process.env.ADMIN_USERNAME || 'admin')) {
    if (!safeEqual(password, process.env.ADMIN_PASSWORD || 'admin123')) throw invalid();
    return res.json({ role: 'admin', token: signToken('admin') });
  }

  // Customer: 10-digit phone or email
  const [[c]] = await pool.query('SELECT * FROM customer WHERE phone = ? OR email = ?', [id, id]);
  if (c && c.password_hash === null)
    throw new AppError(403, 'No online account yet. Please register with this phone number.');
  if (!c || !(await checkPassword(password, c.password_hash))) throw invalid();
  const s = customerSession(c);
  res.json({ role: 'customer', token: s.token, customer: s.user });
}));

export default r;
