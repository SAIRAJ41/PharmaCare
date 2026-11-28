import { useEffect, useState } from 'react';
import { api, qs } from '../api';
import { Modal, Confirm, Field, ErrorAlert, useToast } from '../components/ui';
import { Icon } from '../components/Icons';

// Client-side checks that mirror the server + DB constraints
export function validateForm(fields, v, extra) {
  const e = {};
  for (const f of fields) {
    const x = v[f.key];
    const empty = x === '' || x === null || x === undefined;
    if (empty) { if (f.required) e[f.key] = `${f.label} is required`; continue; }
    if (f.type === 'phone' && !/^\d{10}$/.test(x)) e[f.key] = 'Enter exactly 10 digits';
    if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)) e[f.key] = 'Enter a valid email';
    if (f.type === 'int' && !/^\d+$/.test(String(x))) e[f.key] = `${f.label} must be a whole number ≥ 0`;
    if (f.type === 'money' && !(Number(x) > 0)) e[f.key] = `${f.label} must be greater than 0`;
    if (f.max && String(x).length > f.max) e[f.key] = `Max ${f.max} characters`;
  }
  return { ...e, ...(extra ? extra(v) : {}) };
}

function Input({ f, value, onChange, options, error }) {
  const cls = `input ${error ? 'err' : ''}`;
  if (f.type === 'bool')
    return <label className="check"><input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> {f.label}</label>;
  if (f.type === 'select' || f.optionsFrom)
    return (
      <select className={cls} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select {f.label.toLowerCase()}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  const type = { date: 'date', money: 'number', int: 'number', email: 'email' }[f.type] || 'text';
  return <input className={cls} type={type} step={f.type === 'money' ? '0.01' : undefined} value={value ?? ''}
    placeholder={f.placeholder} maxLength={f.type === 'phone' ? 10 : f.max} onChange={(e) => onChange(e.target.value)} />;
}

/** Generic list + search + add/edit/delete screen driven by a config object (see entities.js) */
export default function EntityPage({ cfg }) {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ q: '' });
  const [opts, setOpts] = useState({});
  const [editing, setEditing] = useState(null); // null | {} (new) | row
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [serverErr, setServerErr] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  // load dropdown options (e.g. medicines/suppliers for batches)
  useEffect(() => {
    const srcs = [...cfg.fields, ...(cfg.filters || [])].filter((f) => f.optionsFrom);
    srcs.forEach((f) => api(f.optionsFrom.url).then((list) =>
      setOpts((o) => ({ ...o, [f.key]: list.map((x) => ({ value: x[f.optionsFrom.value], label: x[f.optionsFrom.label] })) }))));
  }, [cfg]);

  const load = () => {
    setLoading(true);
    api(cfg.endpoint + qs(filter)).then(setRows).catch((e) => toast(e, 'error')).finally(() => setLoading(false));
  };
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [filter, cfg]);

  const open = (row) => {
    const init = {};
    cfg.fields.forEach((f) => (init[f.key] = row ? row[f.key] ?? '' : f.default ?? (f.type === 'bool' ? false : '')));
    if (row) cfg.fields.forEach((f) => f.type === 'bool' && (init[f.key] = !!row[f.key]));
    setValues(init); setErrors({}); setServerErr(null); setEditing(row || {});
  };

  const save = async () => {
    const e = validateForm(cfg.fields, values, cfg.extraValidate);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true); setServerErr(null);
    try {
      const id = editing[cfg.pk];
      const r = await api(cfg.endpoint + (id ? `/${id}` : ''), { method: id ? 'PUT' : 'POST', body: values });
      toast(r.message || 'Saved');
      setEditing(null); load();
    } catch (err) {
      setServerErr(err); setErrors(err.fields || {});
    } finally { setSaving(false); }
  };

  const remove = async () => {
    try {
      const r = await api(`${cfg.endpoint}/${deleting[cfg.pk]}`, { method: 'DELETE' });
      toast(r.message); load();
    } catch (err) { toast(err, 'error'); }
    setDeleting(null);
  };

  const optionsFor = (f) => f.options || opts[f.key] || [];

  return (
    <>
      <div className="page-head">
        <div><h1>{cfg.title}</h1><p>{cfg.subtitle}</p></div>
        <button className="btn btn-primary" onClick={() => open(null)}><Icon.plus /> Add {cfg.singular}</button>
      </div>

      <div className="panel">
        <div className="filters">
          <input className="input search" placeholder={cfg.searchPlaceholder} value={filter.q}
            onChange={(e) => setFilter({ ...filter, q: e.target.value })} />
          {(cfg.filters || []).map((f) =>
            f.type === 'date' ? (
              <input key={f.key} type="date" className="input" title={f.label} value={filter[f.key] || ''}
                onChange={(e) => setFilter({ ...filter, [f.key]: e.target.value })} />
            ) : f.type === 'number' ? (
              <input key={f.key} type="number" className="input" placeholder={f.label} style={{ minWidth: 110, width: 120 }}
                value={filter[f.key] || ''} onChange={(e) => setFilter({ ...filter, [f.key]: e.target.value })} />
            ) : (
              <select key={f.key} className="input" value={filter[f.key] || ''} onChange={(e) => setFilter({ ...filter, [f.key]: e.target.value })}>
                <option value="">{f.label}: All</option>
                {optionsFor(f).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ))}
          {Object.values(filter).some(Boolean) && <button className="btn btn-ghost btn-sm" onClick={() => setFilter({ q: '' })}>Clear</button>}
        </div>

        <div className="table-wrap">
          <table>
            <thead><tr>{cfg.columns.map((c) => <th key={c.key} className={c.num ? 'num' : ''}>{c.label}</th>)}<th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r[cfg.pk]}>
                  {cfg.columns.map((c) => <td key={c.key} className={c.num ? 'num' : ''}>{c.render ? c.render(r) : r[c.key] ?? '—'}</td>)}
                  <td className="actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => open(r)}><Icon.edit /> Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setDeleting(r)}><Icon.trash /></button>
                  </td>
                </tr>
              ))}
              {!loading && !rows.length && <tr><td colSpan={99} className="empty">No records match your search.</td></tr>}
            </tbody>
            {cfg.footer && rows.length > 0 && <tfoot><tr>{cfg.footer(rows)}</tr></tfoot>}
          </table>
        </div>
        <p className="muted" style={{ margin: '12px 2px 0' }}>{rows.length} record(s)</p>
      </div>

      {editing && (
        <Modal title={`${editing[cfg.pk] ? 'Edit' : 'Add'} ${cfg.singular}`} onClose={() => setEditing(null)}
          footer={<><button className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn btn-primary" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save'}</button></>}>
          <ErrorAlert error={serverErr} />
          <div className="form-grid">
            {cfg.fields.map((f) => f.type === 'bool' ? (
              <Input key={f.key} f={f} value={values[f.key]} onChange={(v) => setValues({ ...values, [f.key]: v })} />
            ) : (
              <Field key={f.key} label={f.label} required={f.required} error={errors[f.key]} full={f.full}>
                <Input f={f} value={values[f.key]} options={optionsFor(f)} error={errors[f.key]}
                  onChange={(v) => setValues({ ...values, [f.key]: v })} />
              </Field>
            ))}
          </div>
        </Modal>
      )}
      {deleting && <Confirm text={`Delete "${deleting[cfg.labelKey]}"? This cannot be undone.`} onYes={remove} onNo={() => setDeleting(null)} />}
    </>
  );
}
