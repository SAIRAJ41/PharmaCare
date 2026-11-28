import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, inr, fmtDate } from '../api';
import { Icon } from '../components/Icons';

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [low, setLow] = useState([]);
  const [exp, setExp] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/reports/dashboard').then(setD).catch((e) => setErr(e.message));
    api('/reports/low-stock').then(setLow).catch(() => {});
    api('/reports/expiring').then(setExp).catch(() => {});
  }, []);

  if (err) return <div className="alert error">⚠ {err}</div>;
  if (!d) return <p className="muted">Loading…</p>;
  const s = d.stats;
  const max = Math.max(...d.monthly.map((m) => m.revenue), 1);

  const cards = [
    { label: "Today's revenue", value: inr(s.today_revenue), icon: <Icon.rupee /> },
    { label: 'This month', value: inr(s.month_revenue), icon: <Icon.chart /> },
    { label: 'Low-stock medicines', value: s.low_stock, icon: <Icon.alert />, cls: 'warn' },
    { label: 'Batches expiring ≤ 30d', value: s.expiring, icon: <Icon.clock />, cls: 'amber' },
    { label: 'Medicines', value: s.medicines, icon: <Icon.pill /> },
    { label: 'Customers', value: s.customers, icon: <Icon.users /> },
    { label: 'Suppliers', value: s.suppliers, icon: <Icon.truck /> },
    { label: 'Average bill', value: inr(s.avg_bill), icon: <Icon.receipt /> },
  ];

  return (
    <>
      <div className="page-head">
        <div><h1>Dashboard</h1><p>Today's snapshot of stock, sales and expiry alerts</p></div>
        <Link to="/admin/sales" className="btn btn-primary"><Icon.plus /> New Sale</Link>
      </div>
      <div className="stats">
        {cards.map((c) => (
          <div className="stat" key={c.label}>
            <div className={`ic ${c.cls || ''}`}>{c.icon}</div>
            <div><small>{c.label}</small><b>{c.value}</b></div>
          </div>
        ))}
      </div>

      <div className="two-col">
        <div className="panel">
          <h3>Monthly revenue</h3>
          <div className="bars">
            {d.monthly.map((m) => (
              <div className="bar" key={m.month}>
                <span>{inr(m.revenue).replace('.00', '')}</span>
                <div style={{ height: `${(m.revenue / max) * 80}%` }} />
              </div>
            ))}
          </div>
          <div className="bar-labels">
            {d.monthly.map((m) => <span key={m.month}>{new Date(m.month + '-01').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })} · {m.bills} bills</span>)}
          </div>
        </div>
        <div className="panel">
          <h3>Recent sales <Link to="/admin/sales" className="muted" style={{ fontSize: 13 }}>View all →</Link></h3>
          <table><tbody>
            {d.recent.map((r) => (
              <tr key={r.sale_id}>
                <td><b>#{r.sale_id}</b> {r.customer_name}<div className="muted" style={{ fontSize: 12 }}>{fmtDate(r.sale_date)} · {r.payment_mode}</div></td>
                <td className="num"><b>{inr(r.total_amount)}</b></td>
              </tr>))}
          </tbody></table>
        </div>
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="panel">
          <h3>⚠ Low stock: reorder soon</h3>
          <table>
            <thead><tr><th>Medicine</th><th className="num">Stock</th><th className="num">Reorder at</th></tr></thead>
            <tbody>{low.map((r) => <tr key={r.name}><td>{r.name}</td><td className="num" style={{ color: 'var(--danger)', fontWeight: 700 }}>{r.stock}</td><td className="num">{r.reorder_level}</td></tr>)}
              {!low.length && <tr><td colSpan={3} className="empty">All medicines are well stocked.</td></tr>}</tbody>
          </table>
        </div>
        <div className="panel">
          <h3>⏳ Expiring / expired batches</h3>
          <table>
            <thead><tr><th>Batch</th><th>Medicine</th><th className="num">Qty</th><th>Expiry</th></tr></thead>
            <tbody>{exp.map((r) => (
              <tr key={r.batch_id}><td>{r.batch_no}</td><td>{r.medicine}</td><td className="num">{r.quantity}</td>
                <td>{r.days_left < 0 ? <span className="chip bad">Expired</span> : <span className="chip warn">{r.days_left} days</span>}</td></tr>))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
