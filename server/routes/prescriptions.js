import { Router } from 'express';
import { pool, withTransaction } from '../db.js';
import { wrap, AppError } from '../errors.js';

// Validates header + items; returns cleaned values
function check(body) {
  const fields = {};
  const { customer_id, doctor_name, issue_date, items } = body;
  if (!customer_id) fields.customer_id = 'Customer is required';
  if (!doctor_name || !doctor_name.trim()) fields.doctor_name = 'Doctor name is required';
  if (!issue_date || isNaN(Date.parse(issue_date))) fields.issue_date = 'Issue date must be a valid date';
  else if (new Date(issue_date) > new Date()) fields.issue_date = 'Issue date cannot be in the future';
  if (!Array.isArray(items) || !items.length) fields.items = 'Add at least one medicine';
  else {
    const ids = items.map((i) => Number(i.medicine_id));
    if (new Set(ids).size !== ids.length) fields.items = 'Each medicine can appear only once';
    for (const i of items) {
      if (!i.medicine_id) fields.items = 'Select a medicine for every row';
      else if (!i.dosage || !i.dosage.trim()) fields.items = 'Dosage is required for every medicine';
      else if (!Number.isInteger(Number(i.quantity)) || Number(i.quantity) <= 0) fields.items = 'Quantity must be greater than 0';
    }
  }
  if (Object.keys(fields).length) throw new AppError(400, Object.values(fields)[0], fields);
  return { customer_id, doctor_name: doctor_name.trim(), issue_date, items };
}

async function insertItems(conn, id, items) {
  for (const i of items)
    await conn.query('INSERT INTO prescription_item (prescription_id, medicine_id, dosage, quantity) VALUES (?, ?, ?, ?)',
      [id, i.medicine_id, i.dosage.trim(), Number(i.quantity)]);
}

const r = Router();

// LIST with customer, doctor, item summary; filters: q (patient/doctor), customer_id, from, to
r.get('/', wrap(async (req, res) => {
  const { q, customer_id, from, to } = req.query;
  const where = [];
  const p = [];
  if (q) { where.push('(c.name LIKE ? OR p.doctor_name LIKE ?)'); p.push(`%${q}%`, `%${q}%`); }
  if (customer_id) { where.push('p.customer_id = ?'); p.push(customer_id); }
  if (from) { where.push('p.issue_date >= ?'); p.push(from); }
  if (to) { where.push('p.issue_date <= ?'); p.push(to); }
  const [rows] = await pool.query(
    `SELECT p.*, c.name AS customer_name, c.phone AS customer_phone,
            COUNT(pi.medicine_id) AS item_count,
            GROUP_CONCAT(m.name ORDER BY m.name SEPARATOR ', ') AS medicines
     FROM prescription p
     JOIN customer c ON c.customer_id = p.customer_id
     LEFT JOIN prescription_item pi ON pi.prescription_id = p.prescription_id
     LEFT JOIN medicine m ON m.medicine_id = pi.medicine_id
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     GROUP BY p.prescription_id
     ORDER BY p.issue_date DESC, p.prescription_id DESC`, p);
  res.json(rows);
}));

r.get('/:id', wrap(async (req, res) => {
  const [[p]] = await pool.query(
    `SELECT p.*, c.name AS customer_name FROM prescription p
     JOIN customer c ON c.customer_id = p.customer_id WHERE p.prescription_id = ?`, [req.params.id]);
  if (!p) throw new AppError(404, 'Prescription not found');
  const [items] = await pool.query(
    `SELECT pi.*, m.name AS medicine_name FROM prescription_item pi
     JOIN medicine m ON m.medicine_id = pi.medicine_id WHERE pi.prescription_id = ?`, [req.params.id]);
  res.json({ ...p, items });
}));

r.post('/', wrap(async (req, res) => {
  const d = check(req.body);
  const id = await withTransaction(async (conn) => {
    const [ins] = await conn.query('INSERT INTO prescription (customer_id, doctor_name, issue_date) VALUES (?, ?, ?)',
      [d.customer_id, d.doctor_name, d.issue_date]);
    await insertItems(conn, ins.insertId, d.items);
    return ins.insertId;
  });
  res.status(201).json({ prescription_id: id, message: 'Prescription saved successfully' });
}));

// UPDATE header and replace all items
r.put('/:id', wrap(async (req, res) => {
  const d = check(req.body);
  await withTransaction(async (conn) => {
    const [u] = await conn.query('UPDATE prescription SET customer_id = ?, doctor_name = ?, issue_date = ? WHERE prescription_id = ?',
      [d.customer_id, d.doctor_name, d.issue_date, req.params.id]);
    if (!u.affectedRows) throw new AppError(404, 'Prescription not found');
    await conn.query('DELETE FROM prescription_item WHERE prescription_id = ?', [req.params.id]);
    await insertItems(conn, req.params.id, d.items);
  });
  res.json({ message: 'Prescription updated successfully' });
}));

// DELETE: items cascade; linked sales keep their record (prescription_id -> NULL)
r.delete('/:id', wrap(async (req, res) => {
  const [result] = await pool.query('DELETE FROM prescription WHERE prescription_id = ?', [req.params.id]);
  if (!result.affectedRows) throw new AppError(404, 'Prescription not found');
  res.json({ message: 'Prescription deleted successfully' });
}));

export default r;
