import mysql from 'mysql2/promise';
import 'dotenv/config';

// Connection pool shared by all routes
export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'pharmacare',
  dateStrings: true,        // return DATE/DATETIME as strings (no timezone shifts)
  decimalNumbers: true,     // DECIMAL -> JS number
  connectionLimit: 10,
});

// Run fn(conn) inside a transaction; rolls back on any error
export async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
