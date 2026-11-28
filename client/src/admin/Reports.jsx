import { useEffect, useState } from 'react';
import { api, inr, fmtDate } from '../api';

// Each tab = one SQL report from the server (see database/queries.sql)
const REPORTS = [
  { id: 'monthly-revenue', label: 'Monthly revenue', sql: 'GROUP BY month · COUNT · SUM · AVG', money: ['revenue', 'avg_bill'], totals: ['bills', 'revenue'] },
  { id: 'top-medicines', label: 'Top 5 medicines', sql: '3-table JOIN · SUM · ORDER BY · LIMIT', money: ['revenue'], totals: ['units_sold', 'revenue'] },
  { id: 'top-customers', label: 'Top customers', sql: 'JOIN view · GROUP BY · ORDER BY', money: ['total_spent'], totals: ['visits', 'total_spent'] },
  { id: 'above-average-customers', label: 'Above-average spenders', sql: 'Nested aggregate in HAVING', money: ['total_spent'] },
  { id: 'low-stock', label: 'Low stock', sql: 'LEFT JOIN · GROUP BY · HAVING' },
  { id: 'expiring', label: 'Expiring batches', sql: 'View v_expiring_soon (3-table JOIN)', dates: ['expiry_date'] },
  { id: 'never-sold', label: 'Never sold', sql: 'Nested query · NOT IN', money: ['unit_price'] },
  { id: 'supplier-summary', label: 'Supplier summary', sql: 'LEFT JOIN · COUNT DISTINCT · SUM', money: ['stock_value'], totals: ['batches', 'stock_value'] },
  { id: 'category-summary', label: 'Category summary', sql: 'View · GROUP BY · AVG · HAVING', money: ['avg_price'], totals: ['medicines', 'stock'] },
  { id: 'payment-summary', label: 'Payment modes', sql: 'GROUP BY · COUNT · SUM · AVG', money: ['revenue', 'avg_bill'], totals: ['bills', 'revenue'] },
  { id: 'prescription-details', label: 'Prescription details', sql: '4-table JOIN (prescription, customer, item, medicine)', dates: ['issue_date'] },
];

const title = (k) => k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function Reports() {
  const [active, setActive] = useState(REPORTS[0]);
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState(null);

  useEffect(() => { setErr(null); api('/reports/' + active.id).then(setRows).catch(setErr); }, [active]);

  const cols = rows[0] ? Object.keys(rows[0]) : [];
  const isNum = (k) => typeof rows[0]?.[k] === 'number';
  const fmt = (k, v) => (active.money?.includes(k) ? inr(v) : active.dates?.includes(k) ? fmtDate(v) : v ?? '—');

  return (
    <>
      <div className="page-head"><div><h1>Reports</h1><p>Summary reports built with JOIN, GROUP BY, HAVING, nested queries and views</p></div></div>
      <div className="tabs">
        {REPORTS.map((r) => <button key={r.id} className={`tab ${active.id === r.id ? 'on' : ''}`} onClick={() => setActive(r)}>{r.label}</button>)}
      </div>
      <div className="panel">
        <h3>{active.label} <span className="chip info">{active.sql}</span></h3>
        {err && <div className="alert error">⚠ {err.message}</div>}
        <div className="table-wrap">
          <table>
            <thead><tr>{cols.map((c) => <th key={c} className={isNum(c) ? 'num' : ''}>{title(c)}</th>)}</tr></thead>
            <tbody>
              {rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c} className={isNum(c) ? 'num' : ''}>{fmt(c, r[c])}</td>)}</tr>)}
              {!rows.length && !err && <tr><td className="empty">No rows.</td></tr>}
            </tbody>
            {active.totals && rows.length > 0 && (
              <tfoot><tr>{cols.map((c, i) => (
                <td key={c} className={isNum(c) ? 'num' : ''}>
                  {i === 0 ? 'Total' : active.totals.includes(c) ? fmt(c, rows.reduce((s, r) => s + Number(r[c]), 0)) : ''}
                </td>))}</tr></tfoot>
            )}
          </table>
        </div>
        <p className="muted" style={{ margin: '12px 2px 0' }}>{rows.length} row(s)</p>
      </div>
    </>
  );
}
