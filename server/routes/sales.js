import { Router } from 'express';
import { pool, withTransaction } from '../db.js';
import { wrap, AppError } from '../errors.js';

/**
 * Creates a sale inside a transaction.
 * items: [{ medicine_id, quantity }] -> stock is taken from batches using FEFO
 * (First Expiry, First Out), skipping expired batches. Rolls back if stock is short
 * or a prescription-only medicine has no valid prescription.
 */
export async function createSale({ customer_id, prescription_id, payment_mode = 'CASH', items }) {
  if (!Array.isArray(items) || !items.length) throw new AppError(400, 'Add at least one medicine');
  if (!['CASH', 'UPI', 'CARD'].includes(payment_mode)) throw new AppError(400, 'Payment mode must be CASH, UPI or CARD');

  // merge duplicate medicine lines
  const wanted = new Map();
  for (const it of items) {
    const q = Number(it.quantity);
    if (!Number.isInteger(q) || q <= 0) throw new AppError(400, 'Quantity must be a whole number greater than 0');
    wanted.set(Number(it.medicine_id), (wanted.get(Number(it.medicine_id)) || 0) + q);
  }

  return withTransaction(async (conn) => {
    // validate prescription (must belong to this customer)
    let rxMeds = new Set();
    if (prescription_id) {
      const [[p]] = await conn.query('SELECT * FROM prescription WHERE prescription_id = ?', [prescription_id]);
      if (!p) throw new AppError(400, 'Selected prescription does not exist');
      if (customer_id && p.customer_id !== Number(customer_id))
        throw new AppError(400, 'This prescription belongs to a different customer');
      const [rows] = await conn.query('SELECT medicine_id FROM prescription_item WHERE prescription_id = ?', [prescription_id]);
      rxMeds = new Set(rows.map((r) => r.medicine_id));
    }

    const [ins] = await conn.query(
      'INSERT INTO sale (customer_id, prescription_id, payment_mode) VALUES (?, ?, ?)',
      [customer_id || null, prescription_id || null, payment_mode]);
    const saleId = ins.insertId;

    for (const [medId, qty] of wanted) {
      const [[med]] = await conn.query('SELECT * FROM medicine WHERE medicine_id = ?', [medId]);
      if (!med) throw new AppError(400, `Medicine #${medId} does not exist`);
      if (med.requires_prescription && !rxMeds.has(medId))
        throw new AppError(400, `${med.name} requires a valid prescription that includes it`);

      // lock usable batches, earliest expiry first
      const [batches] = await conn.query(
        `SELECT batch_id, quantity FROM stock_batch
         WHERE medicine_id = ? AND quantity > 0 AND expiry_date > CURDATE()
         ORDER BY expiry_date FOR UPDATE`, [medId]);
      const available = batches.reduce((s, b) => s + b.quantity, 0);
      if (available < qty) throw new AppError(400, `Insufficient stock for ${med.name}: only ${available} available`);

      let left = qty;
      for (const b of batches) {
        if (!left) break;
        const take = Math.min(left, b.quantity);
        await conn.query('INSERT INTO sale_item (sale_id, batch_id, quantity, selling_price) VALUES (?, ?, ?, ?)',
          [saleId, b.batch_id, take, med.unit_price]);
        await conn.query('UPDATE stock_batch SET quantity = quantity - ? WHERE batch_id = ?', [take, b.batch_id]);
        left -= take;
      }
    }
    const [[total]] = await conn.query('SELECT * FROM v_sale_totals WHERE sale_id = ?', [saleId]);
    return total;
  });
}

export async function getSaleDetail(id) {
  const [[sale]] = await pool.query('SELECT * FROM v_sale_totals WHERE sale_id = ?', [id]);
  if (!sale) throw new AppError(404, 'Sale not found');
  const [items] = await pool.query(
    `SELECT si.*, b.batch_no, b.expiry_date, m.name AS medicine_name, m.medicine_id,
            si.quantity * si.selling_price AS line_total
     FROM sale_item si
     JOIN stock_batch b ON b.batch_id = si.batch_id
     JOIN medicine m ON m.medicine_id = b.medicine_id
     WHERE si.sale_id = ?`, [id]);
  return { ...sale, items };
}

const r = Router();

// LIST: filter by date range, payment mode, customer, minimum amount
r.get('/', wrap(async (req, res) => {
  const { from, to, payment_mode, customer_id, q, min_total } = req.query;
  const where = [];
  const p = [];
  if (from) { where.push('DATE(sale_date) >= ?'); p.push(from); }
  if (to) { where.push('DATE(sale_date) <= ?'); p.push(to); }
  if (payment_mode) { where.push('payment_mode = ?'); p.push(payment_mode); }
  if (customer_id) { where.push('customer_id = ?'); p.push(customer_id); }
  if (q) { where.push('customer_name LIKE ?'); p.push(`%${q}%`); }
  if (min_total) { where.push('total_amount >= ?'); p.push(Number(min_total)); }
  const [rows] = await pool.query(
    `SELECT * FROM v_sale_totals ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY sale_date DESC`, p);
  res.json(rows);
}));

r.get('/:id', wrap(async (req, res) => res.json(await getSaleDetail(req.params.id))));

r.post('/', wrap(async (req, res) => {
  const sale = await createSale(req.body);
  res.status(201).json({ ...sale, message: `Sale #${sale.sale_id} saved` });
}));

// UPDATE: only payment mode / customer can change (items are fixed once billed)
r.put('/:id', wrap(async (req, res) => {
  const { payment_mode, customer_id } = req.body;
  const [result] = await pool.query('UPDATE sale SET payment_mode = ?, customer_id = ? WHERE sale_id = ?',
    [payment_mode, customer_id || null, req.params.id]);
  if (!result.affectedRows) throw new AppError(404, 'Sale not found');
  res.json({ message: 'Sale updated successfully' });
}));

// DELETE: cancel sale, return stock to batches, then delete (items cascade)
r.delete('/:id', wrap(async (req, res) => {
  await withTransaction(async (conn) => {
    const [items] = await conn.query('SELECT batch_id, quantity FROM sale_item WHERE sale_id = ?', [req.params.id]);
    for (const it of items)
      await conn.query('UPDATE stock_batch SET quantity = quantity + ? WHERE batch_id = ?', [it.quantity, it.batch_id]);
    const [result] = await conn.query('DELETE FROM sale WHERE sale_id = ?', [req.params.id]);
    if (!result.affectedRows) throw new AppError(404, 'Sale not found');
  });
  res.json({ message: 'Sale cancelled and stock restored' });
}));

export default r;
