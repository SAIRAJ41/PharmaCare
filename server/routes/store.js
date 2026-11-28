import { Router } from 'express';
import { pool } from '../db.js';
import { wrap, AppError } from '../errors.js';
import { validate } from '../validate.js';
import { createSale, getSaleDetail } from './sales.js';
import { hashPassword, customerSession, requireCustomer } from '../auth.js';

// Customer-facing storefront API
const r = Router();

// Medicines in stock, searchable by name/generic/category
r.get('/medicines', wrap(async (req, res) => {
  const { q, category, sort } = req.query;
  const where = ['v.total_stock > 0'];
  const p = [];
  if (q) { where.push('(m.name LIKE ? OR m.generic_name LIKE ? OR m.category LIKE ?)'); p.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  if (category) { where.push('m.category = ?'); p.push(category); }
  const order = { price_asc: 'm.unit_price', price_desc: 'm.unit_price DESC' }[sort] || 'm.name';
  const [rows] = await pool.query(
    `SELECT m.medicine_id, m.name, m.generic_name, m.category, m.manufacturer, m.unit_price,
            m.requires_prescription, v.total_stock
     FROM medicine m JOIN v_stock_summary v ON v.medicine_id = m.medicine_id
     WHERE ${where.join(' AND ')} ORDER BY ${order}`, p);
  res.json(rows);
}));

r.get('/categories', wrap(async (_req, res) => {
  const [rows] = await pool.query(
    'SELECT category, COUNT(*) AS count FROM v_stock_summary WHERE total_stock > 0 GROUP BY category ORDER BY category');
  res.json(rows);
}));

// Register, or activate an existing counter customer (same phone, no password yet)
r.post('/register', wrap(async (req, res) => {
  const { name, phone, email } = validate('customer', req.body, { partial: true });
  const { password = '', confirm_password = '' } = req.body;
  const fields = {};
  if (!name) fields.name = 'Name is required';
  if (!phone) fields.phone = 'Phone is required';
  if (String(password).length < 6) fields.password = 'Password must be at least 6 characters';
  else if (password !== confirm_password) fields.confirm_password = 'Passwords do not match';
  if (Object.keys(fields).length) throw new AppError(400, Object.values(fields)[0], fields);

  const data = { name, phone, email: email || null, password_hash: await hashPassword(password) };
  const [[existing]] = await pool.query('SELECT customer_id, password_hash FROM customer WHERE phone = ?', [phone]);
  if (existing?.password_hash) throw new AppError(409, 'An account with this phone already exists. Please log in.');

  let customerId;
  if (existing) { // activate: keep the same row (and its prescriptions / sales history)
    await pool.query('UPDATE customer SET ? WHERE customer_id = ?', [data, existing.customer_id]);
    customerId = existing.customer_id;
  } else {
    const [ins] = await pool.query('INSERT INTO customer SET ?', [data]);
    customerId = ins.insertId;
  }
  res.status(existing ? 200 : 201).json({ ...customerSession({ customer_id: customerId, ...data }),
    message: existing ? 'Online account activated' : 'Account created' });
}));

// ---------- Logged-in customer only (id comes from the token) ----------

// Customer's prescriptions (with medicine ids, to unlock Rx items at checkout)
r.get('/me/prescriptions', requireCustomer, wrap(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT p.prescription_id, p.doctor_name, p.issue_date,
            GROUP_CONCAT(pi.medicine_id) AS medicine_ids,
            GROUP_CONCAT(m.name SEPARATOR ', ') AS medicines
     FROM prescription p
     JOIN prescription_item pi ON pi.prescription_id = p.prescription_id
     JOIN medicine m ON m.medicine_id = pi.medicine_id
     WHERE p.customer_id = ? GROUP BY p.prescription_id ORDER BY p.issue_date DESC`, [req.customerId]);
  res.json(rows.map((r) => ({ ...r, medicine_ids: r.medicine_ids.split(',').map(Number) })));
}));

r.get('/me/orders', requireCustomer, wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT sale_id FROM sale WHERE customer_id = ? ORDER BY sale_date DESC', [req.customerId]);
  res.json(await Promise.all(rows.map((s) => getSaleDetail(s.sale_id))));
}));

// Place order -> same transactional sale logic as the admin counter
r.post('/orders', requireCustomer, wrap(async (req, res) => {
  const { prescription_id, payment_mode, items } = req.body;
  const sale = await createSale({ customer_id: req.customerId, prescription_id, payment_mode, items });
  res.status(201).json({ ...sale, message: 'Order placed successfully' });
}));

export default r;
