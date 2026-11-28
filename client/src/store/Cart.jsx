import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, inr, fmtDate } from '../api';
import { CategoryArt } from '../components/Icons';
import { ErrorAlert, useToast } from '../components/ui';
import { useStore } from './StoreContext';

export default function Cart() {
  const { cart, setCart, setQty, user, logout, setAuthOpen } = useStore();
  const toast = useToast();
  const nav = useNavigate();
  const [rxList, setRxList] = useState([]);
  const [rxId, setRxId] = useState('');
  const [pay, setPay] = useState('UPI');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) api('/store/me/prescriptions').then(setRxList).catch(expired);
    else setRxList([]);
  }, [user]);

  const total = cart.reduce((s, i) => s + i.unit_price * i.qty, 0);
  const rxItems = cart.filter((i) => i.requires_prescription);
  const chosen = rxList.find((p) => String(p.prescription_id) === String(rxId));
  const uncovered = rxItems.filter((i) => !chosen?.medicine_ids.includes(i.medicine_id));

  // token expired -> log out and ask to log in again
  function expired(x) { if (x.status === 401) { logout(); setAuthOpen(true); } setErr(x); }

  const place = async () => {
    if (!user) return setAuthOpen(true);
    if (uncovered.length) return setErr({ message: `${uncovered.map((i) => i.name).join(', ')} need a prescription that includes them` });
    setBusy(true); setErr(null);
    try {
      const r = await api('/store/orders', { method: 'POST', body: {
        prescription_id: rxId || null, payment_mode: pay,
        items: cart.map((i) => ({ medicine_id: i.medicine_id, quantity: i.qty })) } });
      setCart([]); toast(`Order #${r.sale_id} placed: ${inr(r.total_amount)}`); nav('/orders');
    } catch (x) { expired(x); } finally { setBusy(false); }
  };

  if (!cart.length) return (
    <div className="section" style={{ textAlign: 'center', padding: '80px 6%' }}>
      <h2>Your cart is empty</h2><p className="muted">Add medicines from the store to place an order.</p>
      <Link to="/" className="btn btn-primary">Browse medicines</Link>
    </div>
  );

  return (
    <div className="section">
      <h2>Cart <span className="muted" style={{ fontSize: 16, fontWeight: 500 }}>({cart.length} items)</span></h2>
      <div className="cart-layout">
        <div className="panel">
          {cart.map((i) => (
            <div className="cart-row" key={i.medicine_id}>
              <div className="thumb"><CategoryArt category={i.category} size={48} /></div>
              <div><b>{i.name}</b> {i.requires_prescription ? <span className="chip rx">Rx</span> : null}
                <div className="muted" style={{ fontSize: 12 }}>{i.generic_name} · {inr(i.unit_price)} each</div></div>
              <div className="stepper"><button onClick={() => setQty(i, i.qty - 1)}>−</button><span>{i.qty}</span><button onClick={() => setQty(i, i.qty + 1)}>+</button></div>
              <b style={{ textAlign: 'right' }}>{inr(i.unit_price * i.qty)}</b>
            </div>
          ))}
        </div>
        <div className="panel">
          <h3>Order summary</h3>
          <ErrorAlert error={err} />
          {rxItems.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div className="alert info">Rx: {rxItems.length} item(s) need a doctor's prescription on file.</div>
              {user ? (
                <select className="input" value={rxId} onChange={(e) => setRxId(e.target.value)}>
                  <option value="">Select your prescription</option>
                  {rxList.map((p) => <option key={p.prescription_id} value={p.prescription_id}>
                    RX-{String(p.prescription_id).padStart(3, '0')} · {p.doctor_name} · {fmtDate(p.issue_date)} · {p.medicines}</option>)}
                </select>
              ) : <p className="muted">Log in to choose a prescription.</p>}
              {user && !rxList.length && <p className="muted">No prescriptions on file. Hand your prescription to the pharmacist to have it added.</p>}
            </div>
          )}
          <b style={{ display: 'block', marginBottom: 8 }}>Payment at pickup</b>
          <div className="pay-opts" style={{ marginBottom: 16 }}>
            {['UPI', 'CARD', 'CASH'].map((p) => <label key={p} className={pay === p ? 'on' : ''}><input type="radio" checked={pay === p} onChange={() => setPay(p)} />{p}</label>)}
          </div>
          <div className="summary-row"><span>Items ({cart.reduce((s, i) => s + i.qty, 0)})</span><span>{inr(total)}</span></div>
          <div className="summary-row"><span>Pickup charges</span><span style={{ color: 'var(--ok)' }}>FREE</span></div>
          <div className="summary-row total"><span>To pay</span><span>{inr(total)}</span></div>
          <button className="btn btn-primary btn-block" style={{ marginTop: 14, padding: 14, fontSize: 16 }} disabled={busy} onClick={place}>
            {user ? (busy ? 'Placing order…' : 'Place order') : 'Log in to place order'}
          </button>
        </div>
      </div>
    </div>
  );
}
