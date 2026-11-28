import { useEffect, useState } from 'react';
import { api, qs, fmtDate, today } from '../api';
import { Modal, Confirm, Field, ErrorAlert, useToast } from '../components/ui';
import { Icon } from '../components/Icons';

const blankItem = () => ({ medicine_id: '', dosage: '', quantity: 1 });

export default function Prescriptions() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState({ q: '', from: '', to: '' });
  const [customers, setCustomers] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverErr, setServerErr] = useState(null);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    api('/customers').then(setCustomers);
    api('/medicines').then(setMedicines);
  }, []);
  const load = () => api('/prescriptions' + qs(filter)).then(setRows).catch((e) => toast(e, 'error'));
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [filter]);

  const open = async (row) => {
    setErrors({}); setServerErr(null);
    if (!row) return setForm({ customer_id: '', doctor_name: '', issue_date: today(), items: [blankItem()] });
    const full = await api(`/prescriptions/${row.prescription_id}`);
    setForm({ ...full, items: full.items.map(({ medicine_id, dosage, quantity }) => ({ medicine_id, dosage, quantity })) });
  };

  const setItem = (i, k, v) => setForm({ ...form, items: form.items.map((it, j) => (j === i ? { ...it, [k]: v } : it)) });

  const save = async () => {
    const e = {};
    if (!form.customer_id) e.customer_id = 'Customer is required';
    if (!form.doctor_name.trim()) e.doctor_name = 'Doctor name is required';
    if (!form.issue_date) e.issue_date = 'Issue date is required';
    else if (form.issue_date > today()) e.issue_date = 'Issue date cannot be in the future';
    const ids = form.items.map((i) => i.medicine_id);
    if (form.items.some((i) => !i.medicine_id || !i.dosage.trim() || !(Number(i.quantity) > 0)))
      e.items = 'Every row needs a medicine, dosage and quantity > 0';
    else if (new Set(ids).size !== ids.length) e.items = 'Each medicine can appear only once';
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      const id = form.prescription_id;
      const r = await api('/prescriptions' + (id ? `/${id}` : ''), { method: id ? 'PUT' : 'POST', body: form });
      toast(r.message); setForm(null); load();
    } catch (err) { setServerErr(err); setErrors(err.fields || {}); }
  };

  const remove = async () => {
    try { const r = await api(`/prescriptions/${deleting.prescription_id}`, { method: 'DELETE' }); toast(r.message); load(); }
    catch (err) { toast(err, 'error'); }
    setDeleting(null);
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Prescriptions</h1><p>Doctor prescriptions and the medicines they authorise</p></div>
        <button className="btn btn-primary" onClick={() => open(null)}><Icon.plus /> Add Prescription</button>
      </div>
      <div className="panel">
        <div className="filters">
          <input className="input search" placeholder="Search patient or doctor…" value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} />
          <input type="date" className="input" title="Issued from" value={filter.from} onChange={(e) => setFilter({ ...filter, from: e.target.value })} />
          <input type="date" className="input" title="Issued to" value={filter.to} onChange={(e) => setFilter({ ...filter, to: e.target.value })} />
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>#</th><th>Patient</th><th>Doctor</th><th>Issued</th><th>Medicines</th><th className="num">Items</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.prescription_id}>
                  <td>RX-{String(r.prescription_id).padStart(3, '0')}</td>
                  <td><b>{r.customer_name}</b><div className="muted" style={{ fontSize: 12 }}>{r.customer_phone}</div></td>
                  <td>{r.doctor_name}</td>
                  <td>{fmtDate(r.issue_date)}</td>
                  <td style={{ maxWidth: 320 }}>{r.medicines}</td>
                  <td className="num">{r.item_count}</td>
                  <td className="actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => open(r)}><Icon.edit /> Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setDeleting(r)}><Icon.trash /></button>
                  </td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={7} className="empty">No prescriptions found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {form && (
        <Modal wide title={form.prescription_id ? `Edit RX-${String(form.prescription_id).padStart(3, '0')}` : 'New Prescription'} onClose={() => setForm(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save</button></>}>
          <ErrorAlert error={serverErr} />
          <div className="form-grid" style={{ gridTemplateColumns: '1.3fr 1.3fr 1fr', marginBottom: 18 }}>
            <Field label="Patient" required error={errors.customer_id}>
              <select className={`input ${errors.customer_id ? 'err' : ''}`} value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                <option value="">Select customer</option>
                {customers.map((c) => <option key={c.customer_id} value={c.customer_id}>{c.name} ({c.phone})</option>)}
              </select>
            </Field>
            <Field label="Doctor name" required error={errors.doctor_name}>
              <input className={`input ${errors.doctor_name ? 'err' : ''}`} value={form.doctor_name} placeholder="Dr. …" onChange={(e) => setForm({ ...form, doctor_name: e.target.value })} />
            </Field>
            <Field label="Issue date" required error={errors.issue_date}>
              <input type="date" className={`input ${errors.issue_date ? 'err' : ''}`} value={form.issue_date} max={today()} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} />
            </Field>
          </div>
          <div className="spaced" style={{ marginBottom: 10 }}>
            <b>Prescribed medicines</b>
            <button className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, items: [...form.items, blankItem()] })}><Icon.plus /> Add row</button>
          </div>
          <div className="line-items">
            {form.items.map((it, i) => (
              <div className="line" key={i}>
                <select className="input" value={it.medicine_id} onChange={(e) => setItem(i, 'medicine_id', e.target.value)}>
                  <option value="">Select medicine</option>
                  {medicines.map((m) => <option key={m.medicine_id} value={m.medicine_id}>{m.name}{m.requires_prescription ? ' (Rx)' : ''}</option>)}
                </select>
                <input className="input" placeholder="Dosage e.g. 1-0-1 after food" value={it.dosage} onChange={(e) => setItem(i, 'dosage', e.target.value)} />
                <input className="input" type="number" min="1" value={it.quantity} onChange={(e) => setItem(i, 'quantity', e.target.value)} />
                <button className="btn btn-danger btn-sm" style={{ height: 40 }} disabled={form.items.length === 1}
                  onClick={() => setForm({ ...form, items: form.items.filter((_, j) => j !== i) })}><Icon.trash /></button>
              </div>
            ))}
          </div>
          {errors.items && <p className="msg" style={{ color: 'var(--danger)', fontSize: 12 }}>{errors.items}</p>}
        </Modal>
      )}
      {deleting && <Confirm text={`Delete prescription RX-${String(deleting.prescription_id).padStart(3, '0')}? Linked sales are kept but unlinked.`} onYes={remove} onNo={() => setDeleting(null)} />}
    </>
  );
}
