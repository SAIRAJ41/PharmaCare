import { Router } from 'express';
import { pool } from '../db.js';
import { wrap, AppError } from '../errors.js';
import { validate } from '../validate.js';

/**
 * Generic CRUD router for a simple table.
 * baseSql: any SELECT (may use JOIN / GROUP BY); it is wrapped as subquery `t`
 *          so search + filters can be applied as a WHERE on its output columns.
 * search:  output columns matched by ?q= (LIKE)
 * filters: { queryParam: (value) => [sqlFragment, params[]] }
 * readCols: columns returned by GET /:id (lets a table hide secret columns)
 */
export function crudRouter({ table, pk, baseSql, search = [], filters = {}, orderBy, readCols = '*' }) {
  const r = Router();

  // LIST with multi-criteria search + filters
  r.get('/', wrap(async (req, res) => {
    const where = [];
    const params = [];
    if (req.query.q) {
      where.push('(' + search.map((c) => `t.${c} LIKE ?`).join(' OR ') + ')');
      search.forEach(() => params.push(`%${req.query.q}%`));
    }
    for (const [key, fn] of Object.entries(filters)) {
      const v = req.query[key];
      if (v === undefined || v === '') continue;
      const [sql, p] = fn(v);
      where.push(sql);
      params.push(...p);
    }
    const sql = `SELECT * FROM (${baseSql}) AS t
                 ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
                 ORDER BY ${orderBy || 't.' + pk}`;
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  }));

  // READ one
  r.get('/:id', wrap(async (req, res) => {
    const [rows] = await pool.query(`SELECT ${readCols} FROM ${table} WHERE ${pk} = ?`, [req.params.id]);
    if (!rows.length) throw new AppError(404, 'Record not found');
    res.json(rows[0]);
  }));

  // CREATE
  r.post('/', wrap(async (req, res) => {
    const data = validate(table, req.body);
    const [result] = await pool.query(`INSERT INTO ${table} SET ?`, [data]);
    res.status(201).json({ [pk]: result.insertId, ...data, message: 'Record added successfully' });
  }));

  // UPDATE
  r.put('/:id', wrap(async (req, res) => {
    const data = validate(table, req.body);
    const [result] = await pool.query(`UPDATE ${table} SET ? WHERE ${pk} = ?`, [data, req.params.id]);
    if (!result.affectedRows) throw new AppError(404, 'Record not found');
    res.json({ [pk]: Number(req.params.id), ...data, message: 'Record updated successfully' });
  }));

  // DELETE (FK RESTRICT errors are turned into friendly messages by errorHandler)
  r.delete('/:id', wrap(async (req, res) => {
    const [result] = await pool.query(`DELETE FROM ${table} WHERE ${pk} = ?`, [req.params.id]);
    if (!result.affectedRows) throw new AppError(404, 'Record not found');
    res.json({ message: 'Record deleted successfully' });
  }));

  return r;
}

// ---------- Concrete routers ----------

export const suppliers = crudRouter({
  table: 'supplier', pk: 'supplier_id',
  baseSql: `SELECT s.*, COUNT(b.batch_id) AS batch_count,
                   COALESCE(SUM(b.quantity * b.purchase_price), 0) AS stock_value
            FROM supplier s LEFT JOIN stock_batch b ON b.supplier_id = s.supplier_id
            GROUP BY s.supplier_id`,
  search: ['name', 'phone', 'email', 'address'],
  orderBy: 't.name',
});

export const medicines = crudRouter({
  table: 'medicine', pk: 'medicine_id',
  baseSql: `SELECT m.*, v.total_stock, v.nearest_expiry, v.is_low_stock
            FROM medicine m JOIN v_stock_summary v ON v.medicine_id = m.medicine_id`,
  search: ['name', 'generic_name', 'manufacturer'],
  filters: {
    category:  (v) => ['t.category = ?', [v]],
    rx:        (v) => ['t.requires_prescription = ?', [v === 'true' ? 1 : 0]],
    low_stock: (v) => ['t.is_low_stock = ?', [v === 'true' ? 1 : 0]],
    min_price: (v) => ['t.unit_price >= ?', [Number(v)]],
    max_price: (v) => ['t.unit_price <= ?', [Number(v)]],
  },
  orderBy: 't.name',
});

export const batches = crudRouter({
  table: 'stock_batch', pk: 'batch_id',
  baseSql: `SELECT b.*, m.name AS medicine_name, s.name AS supplier_name,
                   DATEDIFF(b.expiry_date, CURDATE()) AS days_left,
                   CASE WHEN b.expiry_date <= CURDATE() THEN 'EXPIRED'
                        WHEN b.expiry_date <= CURDATE() + INTERVAL 30 DAY THEN 'EXPIRING'
                        ELSE 'OK' END AS status
            FROM stock_batch b
            JOIN medicine m ON m.medicine_id = b.medicine_id
            JOIN supplier s ON s.supplier_id = b.supplier_id`,
  search: ['batch_no', 'medicine_name', 'supplier_name'],
  filters: {
    medicine_id: (v) => ['t.medicine_id = ?', [v]],
    supplier_id: (v) => ['t.supplier_id = ?', [v]],
    status:      (v) => ['t.status = ?', [v]],
    from:        (v) => ['t.expiry_date >= ?', [v]],
    to:          (v) => ['t.expiry_date <= ?', [v]],
  },
  orderBy: 't.expiry_date',
});

// Never expose password_hash: only a has_account flag
export const customers = crudRouter({
  table: 'customer', pk: 'customer_id',
  readCols: 'customer_id, name, phone, email, dob, password_hash IS NOT NULL AS has_account',
  baseSql: `SELECT c.customer_id, c.name, c.phone, c.email, c.dob, c.password_hash IS NOT NULL AS has_account,
                   COUNT(v.sale_id) AS visits, COALESCE(SUM(v.total_amount), 0) AS total_spent
            FROM customer c LEFT JOIN v_sale_totals v ON v.customer_id = c.customer_id
            GROUP BY c.customer_id`,
  search: ['name', 'phone', 'email'],
  orderBy: 't.name',
});
