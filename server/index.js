import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { pool } from './db.js';
import { errorHandler } from './errors.js';
import { suppliers, medicines, batches, customers } from './routes/crud.js';
import prescriptions from './routes/prescriptions.js';
import sales from './routes/sales.js';
import reports from './routes/reports.js';
import store from './routes/store.js';

const app = express();
app.use(cors());
app.use(express.json());

// Admin APIs (one per ERD entity)
app.use('/api/suppliers', suppliers);
app.use('/api/medicines', medicines);
app.use('/api/batches', batches);
app.use('/api/customers', customers);
app.use('/api/prescriptions', prescriptions);
app.use('/api/sales', sales);
app.use('/api/reports', reports);

// Customer storefront API
app.use('/api/store', store);

app.get('/api/health', async (_req, res) => {
  const [[row]] = await pool.query('SELECT VERSION() AS mysql');
  res.json({ ok: true, ...row });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`PharmaCare API running on http://localhost:${PORT}`));
