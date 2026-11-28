import { Router } from 'express';
import { pool } from '../db.js';
import { wrap, AppError } from '../errors.js';
import { validate } from '../validate.js';
import { createSale, getSaleDetail } from './sales.js';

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

// "Login" by phone number
r.post('/login', wrap(async (req, res) => {
  const phone = String(req.body.phone || '').trim();
  if (!/^\d{10}$/.test(phone)) throw new AppError(400, 'Enter a valid 10-digit phone number');
  const [[c]] = await pool.query('SELECT * FROM customer WHERE phone = ?', [phone]);
  if (!c) throw new AppError(404, 'No account with this phone number. Please register.');
  res.json(c);
}));

r.post('/register', wrap(async (req, res) => {
  const data = validate('customer', req.body);
  const [ins] = await pool.query('INSERT INTO customer SET ?', [data]);
  res.status(201).json({ customer_id: ins.insertId, ...data });
}));

// Customer's prescriptions (with medicine ids, to unlock Rx items at checkout)
r.get('/customers/:id/prescriptions', wrap(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT p.prescription_id, p.doctor_name, p.issue_date,
            GROUP_CONCAT(pi.medicine_id) AS medicine_ids,
            GROUP_CONCAT(m.name SEPARATOR ', ') AS medicines
     FROM prescription p
     JOIN prescription_item pi ON pi.prescription_id = p.prescription_id
     JOIN medicine m ON m.medicine_id = pi.medicine_id
     WHERE p.customer_id = ? GROUP BY p.prescription_id ORDER BY p.issue_date DESC`, [req.params.id]);
  res.json(rows.map((r) => ({ ...r, medicine_ids: r.medicine_ids.split(',').map(Number) })));
}));

r.get('/customers/:id/orders', wrap(async (req, res) => {
  const [rows] = await pool.query('SELECT sale_id FROM sale WHERE customer_id = ? ORDER BY sale_date DESC', [req.params.id]);
  res.json(await Promise.all(rows.map((s) => getSaleDetail(s.sale_id))));
}));

// Place order -> same transactional sale logic as the admin counter
r.post('/orders', wrap(async (req, res) => {
  if (!req.body.customer_id) throw new AppError(401, 'Please log in to place an order');
  const sale = await createSale(req.body);
  res.status(201).json({ ...sale, message: 'Order placed successfully' });
}));

export default r;
