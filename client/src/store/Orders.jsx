import { useEffect, useState } from 'react';
import { api, inr, fmtDate } from '../api';
import { ErrorAlert } from '../components/ui';
import { useStore } from './StoreContext';

export default function Orders() {
  const { user, logout, setAuthOpen } = useStore();
  const [orders, setOrders] = useState([]);
  const [rx, setRx] = useState([]);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (!user) return;
    // token expired -> log out and ask to log in again
    const fail = (x) => { if (x.status === 401) { logout(); setAuthOpen(true); } else setErr(x); };
    api('/store/me/orders').then(setOrders).catch(fail);
    api('/store/me/prescriptions').then(setRx).catch(fail);
  }, [user]);

  if (!user) return (
    <div className="section" style={{ textAlign: 'center', padding: '80px 6%' }}>
      <h2>Log in to see your orders</h2>
      <button className="btn btn-primary" onClick={() => setAuthOpen(true)}>Log in</button>
    </div>
  );

  return (
    <div className="section">
      <ErrorAlert error={err} />
      <h2>My prescriptions</h2>
      <div className="grid" style={{ marginBottom: 36 }}>
        {rx.map((p) => (
          <div className="order-card" key={p.prescription_id}>
            <div className="spaced"><b>RX-{String(p.prescription_id).padStart(3, '0')}</b><span className="muted">{fmtDate(p.issue_date)}</span></div>
            <div style={{ margin: '6px 0' }}>{p.doctor_name}</div>
            <div className="muted">{p.medicines}</div>
          </div>
        ))}
        {!rx.length && <p className="muted">No prescriptions on file.</p>}
      </div>

      <h2>My orders</h2>
      {orders.map((o) => (
        <div className="order-card" key={o.sale_id}>
          <div className="spaced" style={{ marginBottom: 10 }}>
            <div><b>Order #{o.sale_id}</b> <span className="muted">· {fmtDate(o.sale_date)} · {o.payment_mode}</span></div>
            <b style={{ fontSize: 16 }}>{inr(o.total_amount)}</b>
          </div>
          <table><tbody>
            {o.items.map((i) => <tr key={i.batch_id}><td>{i.medicine_name}</td><td className="muted">Batch {i.batch_no} · exp {fmtDate(i.expiry_date)}</td>
              <td className="num">{i.quantity} × {inr(i.selling_price)}</td><td className="num"><b>{inr(i.line_total)}</b></td></tr>)}
          </tbody></table>
        </div>
      ))}
      {!orders.length && <p className="muted">No orders yet.</p>}
    </div>
  );
}
