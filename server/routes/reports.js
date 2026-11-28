import { Router } from 'express';
import { pool } from '../db.js';
import { wrap } from '../errors.js';

// Each report = one SQL query from database/queries.sql
const REPORTS = {
  'low-stock': `
    SELECT m.name, m.category, m.reorder_level, COALESCE(SUM(b.quantity), 0) AS stock
    FROM medicine m
    LEFT JOIN stock_batch b ON b.medicine_id = m.medicine_id AND b.expiry_date > CURDATE()
    GROUP BY m.medicine_id, m.name, m.category, m.reorder_level
    HAVING stock < m.reorder_level ORDER BY stock`,
  'expiring': `SELECT * FROM v_expiring_soon ORDER BY expiry_date`,
  'top-medicines': `
    SELECT m.name, m.category, SUM(si.quantity) AS units_sold, SUM(si.quantity * si.selling_price) AS revenue
    FROM sale_item si
    JOIN stock_batch b ON b.batch_id = si.batch_id
    JOIN medicine m ON m.medicine_id = b.medicine_id
    GROUP BY m.medicine_id, m.name, m.category ORDER BY units_sold DESC LIMIT 5`,
  'monthly-revenue': `
    SELECT DATE_FORMAT(sale_date, '%Y-%m') AS month, COUNT(*) AS bills,
           SUM(total_amount) AS revenue, ROUND(AVG(total_amount), 2) AS avg_bill
    FROM v_sale_totals GROUP BY month ORDER BY month`,
  'top-customers': `
    SELECT c.name, c.phone, COUNT(v.sale_id) AS visits, SUM(v.total_amount) AS total_spent
    FROM customer c JOIN v_sale_totals v ON v.customer_id = c.customer_id
    GROUP BY c.customer_id, c.name, c.phone ORDER BY total_spent DESC LIMIT 5`,
  'never-sold': `
    SELECT m.name, m.category, m.unit_price FROM medicine m
    WHERE m.medicine_id NOT IN (
      SELECT b.medicine_id FROM stock_batch b JOIN sale_item si ON si.batch_id = b.batch_id)`,
  'above-average-customers': `
    SELECT c.name, SUM(v.total_amount) AS total_spent
    FROM customer c JOIN v_sale_totals v ON v.customer_id = c.customer_id
    GROUP BY c.customer_id, c.name
    HAVING total_spent > (SELECT AVG(cust_total) FROM (
      SELECT SUM(total_amount) AS cust_total FROM v_sale_totals
      WHERE customer_id IS NOT NULL GROUP BY customer_id) AS t)
    ORDER BY total_spent DESC`,
  'supplier-summary': `
    SELECT s.name AS supplier, COUNT(b.batch_id) AS batches, COUNT(DISTINCT b.medicine_id) AS medicines,
           COALESCE(SUM(b.quantity * b.purchase_price), 0) AS stock_value
    FROM supplier s LEFT JOIN stock_batch b ON b.supplier_id = s.supplier_id
    GROUP BY s.supplier_id, s.name ORDER BY stock_value DESC`,
  'category-summary': `
    SELECT category, COUNT(*) AS medicines, ROUND(AVG(unit_price), 2) AS avg_price, SUM(total_stock) AS stock
    FROM v_stock_summary GROUP BY category HAVING COUNT(*) > 1 ORDER BY medicines DESC`,
  'payment-summary': `
    SELECT payment_mode, COUNT(*) AS bills, SUM(total_amount) AS revenue, ROUND(AVG(total_amount), 2) AS avg_bill
    FROM v_sale_totals GROUP BY payment_mode`,
  'prescription-details': `
    SELECT p.prescription_id, c.name AS patient, p.doctor_name, p.issue_date, m.name AS medicine, pi.dosage, pi.quantity
    FROM prescription p
    JOIN customer c ON c.customer_id = p.customer_id
    JOIN prescription_item pi ON pi.prescription_id = p.prescription_id
    JOIN medicine m ON m.medicine_id = pi.medicine_id
    ORDER BY p.issue_date DESC, p.prescription_id`,
};

const r = Router();

r.get('/dashboard', wrap(async (_req, res) => {
  const [[stats]] = await pool.query(`
    SELECT (SELECT COUNT(*) FROM medicine) AS medicines,
           (SELECT COUNT(*) FROM customer) AS customers,
           (SELECT COUNT(*) FROM supplier) AS suppliers,
           (SELECT COUNT(*) FROM v_stock_summary WHERE is_low_stock) AS low_stock,
           (SELECT COUNT(*) FROM v_expiring_soon) AS expiring,
           (SELECT COALESCE(SUM(total_amount), 0) FROM v_sale_totals WHERE DATE(sale_date) = CURDATE()) AS today_revenue,
           (SELECT COALESCE(SUM(total_amount), 0) FROM v_sale_totals
             WHERE DATE_FORMAT(sale_date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')) AS month_revenue,
           (SELECT COALESCE(ROUND(AVG(total_amount), 2), 0) FROM v_sale_totals) AS avg_bill`);
  const [recent] = await pool.query('SELECT * FROM v_sale_totals ORDER BY sale_date DESC LIMIT 6');
  const [monthly] = await pool.query(REPORTS['monthly-revenue']);
  res.json({ stats, recent, monthly });
}));

r.get('/:name', wrap(async (req, res) => {
  const sql = REPORTS[req.params.name];
  if (!sql) return res.status(404).json({ error: 'Unknown report' });
  const [rows] = await pool.query(sql);
  res.json(rows);
}));

export default r;
