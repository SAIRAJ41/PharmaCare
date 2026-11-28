import { useEffect, useMemo, useState } from 'react';
import { api, qs, inr, fmtDate } from '../api';
import { Modal, Confirm, Field, ErrorAlert, useToast } from '../components/ui';
import { Icon } from '../components/Icons';

const blankLine = () => ({ medicine_id: '', quantity: 1 });

export default function Sales() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState({ q: '', from: '', to: '', payment_mode: '', min_total: '' });
  const [customers, setCustomers] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [form, setForm] = useState(null);
  const [formErr, setFormErr] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = () => api('/sales' + qs(filter)).then(setRows).catch((e) => toast(e, 'error'));
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [filter]);
  useEffect(() => { api('/customers').then(setCustomers); }, []);

  const openNew = () => {
    api('/medicines').then(setMedicines); // refresh stock
    setFormErr(null); setPrescriptions([]);
    setForm({ customer_id: '', prescription_id: '', payment_mode: 'CASH', items: [blankLine()] });
  };
  // prescriptions available for the chosen customer
  useEffect(() => {
    if (form?.customer_id) api('/prescriptions' + qs({ customer_id: form.customer_id })).then(setPrescriptions);
    else setPrescriptions([]);
  }, [form?.customer_id]);

  const medById = useMemo(() => Object.fromEntries(medicines.map((m) => [String(m.medicine_id), m])), [medicines]);
  const total = form ? form.items.reduce((s, it) => s + (medById[it.medicine_id]?.unit_price || 0) * (Number(it.quantity) || 0), 0) : 0;
  const setLine = (i, k, v) => setForm({ ...form, items: form.items.map((it, j) => (j === i ? { ...it, [k]: v } : it)) });

  const save = async () => {
    // client-side checks before hitting the server
    if (form.items.some((i) => !i.medicine_id)) return setFormErr({ message: 'Select a medicine on every line' });
    if (form.items.some((i) => !Number.isInteger(Number(i.quantity)) || Number(i.quantity) <= 0)) return setFormErr({ message: 'Quantity must be a whole number above 0' });
    const over = form.items.find((i) => Number(i.quantity) > (medById[i.medicine_id]?.total_stock || 0));
    if (over) return setFormErr({ message: `Only ${medById[over.medicine_id].total_stock} units of ${medById[over.medicine_id].name} in stock` });
    const needsRx = form.items.find((i) => medById[i.medicine_id]?.requires_prescription);
    if (needsRx && !form.prescription_id) return setFormErr({ message: `${medById[needsRx.medicine_id].name} is prescription-only: select a prescription` });
    try {
      const r = await api('/sales', { method: 'POST', body: form });
      toast(`${r.message}: ${inr(r.total_amount)}`); setForm(null); load();
    } catch (err) { setFormErr(err); }
  };

  const view = async (id) => setViewing(await api(`/sales/${id}`));
  const updatePayment = async (mode) => {
    try {
      await api(`/sales/${viewing.sale_id}`, { method: 'PUT', body: { payment_mode: mode, customer_id: viewing.customer_id } });
      setViewing({ ...viewing, payment_mode: mode }); toast('Payment mode updated'); load();
    } catch (err) { toast(err, 'error'); }
  };
  const remove = async () => {
    try { const r = await api(`/sales/${deleting.sale_id}`, { method: 'DELETE' }); toast(r.message); load(); }
    catch (err) { toast(err, 'error'); }
    setDeleting(null);
  };

  const sum = rows.reduce((s, r) => s + r.total_amount, 0);

  return (
    <>
      <div className="page-head">
        <div><h1>Sales &amp; Billing</h1><p>Counter sales and online orders. Stock is deducted FEFO (first expiry, first out)</p></div>
        <button className="btn btn-primary" onClick={openNew}><Icon.plus /> New Sale</button>
      </div>
      <div className="panel">
        <div className="filters">
          <input className="input search" placeholder="Search customer…" value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} />
          <input type="date" className="input" title="From" value={filter.from} onChange={(e) => setFilter({ ...filter, from: e.target.value })} />
          <input type="date" className="input" title="To" value={filter.to} onChange={(e) => setFilter({ ...filter, to: e.target.value })} />
          <select className="input" value={filter.payment_mode} onChange={(e) => setFilter({ ...filter, payment_mode: e.target.value })}>
            <option value="">Payment: All</option><option>CASH</option><option>UPI</option><option>CARD</option>
          </select>
          <input type="number" className="input" placeholder="Min ₹" style={{ width: 110, minWidth: 110 }} value={filter.min_total} onChange={(e) => setFilter({ ...filter, min_total: e.target.value })} />
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Bill</th><th>Date</th><th>Customer</th><th>Payment</th><th>Rx</th><th className="num">Items</th><th className="num">Total</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.sale_id}>
                  <td><b>#{r.sale_id}</b></td>
                  <td>{fmtDate(r.sale_date)} <span className="muted">{r.sale_date.slice(11, 16)}</span></td>
                  <td>{r.customer_name}</td>
                  <td><span className="chip info">{r.payment_mode}</span></td>
                  <td>{r.prescription_id ? <span className="chip rx">RX-{String(r.prescription_id).padStart(3, '0')}</span> : '—'}</td>
                  <td className="num">{r.item_count}</td>
                  <td className="num"><b>{inr(r.total_amount)}</b></td>
                  <td className="actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => view(r.sale_id)}><Icon.eye /> View</button>
                    <button className="btn btn-danger btn-sm" title="Cancel sale" onClick={() => setDeleting(r)}><Icon.trash /></button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={8} className="empty">No sales found.</td></tr>}
            </tbody>
            {rows.length > 0 && <tfoot><tr><td colSpan={6}>{rows.length} bills · average {inr(sum / rows.length)}</td><td className="num">{inr(sum)}</td><td /></tr></tfoot>}
          </table>
        </div>
      </div>

      {form && (
        <Modal wide title="New Sale" onClose={() => setForm(null)}
          footer={<><span style={{ marginRight: 'auto', fontSize: 18, fontWeight: 800 }}>Total: {inr(total)}</span>
            <button className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={save}>Save bill</button></>}>
          <ErrorAlert error={formErr} />
          <div className="form-grid" style={{ gridTemplateColumns: '1.3fr 1.3fr 1fr', marginBottom: 18 }}>
            <Field label="Customer (optional)">
              <select className="input" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value, prescription_id: '' })}>
                <option value="">Walk-in customer</option>
                {customers.map((c) => <option key={c.customer_id} value={c.customer_id}>{c.name} ({c.phone})</option>)}
              </select>
            </Field>
            <Field label="Prescription">
              <select className="input" value={form.prescription_id} disabled={!form.customer_id} onChange={(e) => setForm({ ...form, prescription_id: e.target.value })}>
                <option value="">{form.customer_id ? 'None' : 'Select customer first'}</option>
                {prescriptions.map((p) => <option key={p.prescription_id} value={p.prescription_id}>RX-{String(p.prescription_id).padStart(3, '0')} · {p.doctor_name} · {p.medicines}</option>)}
              </select>
            </Field>
            <Field label="Payment mode" required>
              <select className="input" value={form.payment_mode} onChange={(e) => setForm({ ...form, payment_mode: e.target.value })}>
                <option>CASH</option><option>UPI</option><option>CARD</option>
              </select>
            </Field>
          </div>
          <div className="spaced" style={{ marginBottom: 10 }}>
            <b>Items</b>
            <button className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, items: [...form.items, blankLine()] })}><Icon.plus /> Add item</button>
          </div>
          <div className="line-items">
            {form.items.map((it, i) => {
              const m = medById[it.medicine_id];
              return (
                <div className="line sale" key={i}>
                  <select className="input" value={it.medicine_id} onChange={(e) => setLine(i, 'medicine_id', e.target.value)}>
                    <option value="">Select medicine</option>
                    {medicines.map((m) => <option key={m.medicine_id} value={m.medicine_id} disabled={!m.total_stock}>
                      {m.name}{m.requires_prescription ? ' (Rx)' : ''} · {m.total_stock} in stock</option>)}
                  </select>
                  <input className="input" type="number" min="1" value={it.quantity} onChange={(e) => setLine(i, 'quantity', e.target.value)} />
                  <div style={{ padding: '10px 0', fontWeight: 700, textAlign: 'right' }}>{m ? inr(m.unit_price * (Number(it.quantity) || 0)) : '—'}</div>
                  <button className="btn btn-danger btn-sm" style={{ height: 40 }} disabled={form.items.length === 1}
                    onClick={() => setForm({ ...form, items: form.items.filter((_, j) => j !== i) })}><Icon.trash /></button>
                </div>
              );
            })}
          </div>
        </Modal>
      )}

      {viewing && (
        <Modal title={`Bill #${viewing.sale_id}`} onClose={() => setViewing(null)} wide
          footer={<button className="btn btn-primary" onClick={() => setViewing(null)}>Close</button>}>
          <div className="spaced" style={{ marginBottom: 14 }}>
            <div><b>{viewing.customer_name}</b><div className="muted">{fmtDate(viewing.sale_date)} {viewing.sale_date.slice(11, 16)}
              {viewing.prescription_id && <> · RX-{String(viewing.prescription_id).padStart(3, '0')}</>}</div></div>
            <div className="pay-opts" style={{ width: 280 }}>
              {['CASH', 'UPI', 'CARD'].map((p) => <label key={p} className={viewing.payment_mode === p ? 'on' : ''} onClick={() => updatePayment(p)}>{p}</label>)}
            </div>
          </div>
          <table>
            <thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th className="num">Qty</th><th className="num">Price</th><th className="num">Amount</th></tr></thead>
            <tbody>{viewing.items.map((it) => (
              <tr key={it.batch_id}><td>{it.medicine_name}</td><td>{it.batch_no}</td><td>{fmtDate(it.expiry_date)}</td>
                <td className="num">{it.quantity}</td><td className="num">{inr(it.selling_price)}</td><td className="num">{inr(it.line_total)}</td></tr>))}
            </tbody>
            <tfoot><tr><td colSpan={5}>Total</td><td className="num">{inr(viewing.total_amount)}</td></tr></tfoot>
          </table>
        </Modal>
      )}
      {deleting && <Confirm text={`Cancel bill #${deleting.sale_id} (${inr(deleting.total_amount)})? Its stock will be returned to the batches.`} onYes={remove} onNo={() => setDeleting(null)} />}
    </>
  );
}
