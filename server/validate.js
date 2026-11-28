import { AppError } from './errors.js';

// Field rules per table: type, required, max length, min value
export const SCHEMAS = {
  supplier: {
    name:    { label: 'Name', type: 'string', required: true, max: 100 },
    phone:   { label: 'Phone', type: 'phone', required: true },
    email:   { label: 'Email', type: 'email', max: 100 },
    address: { label: 'Address', type: 'string', max: 255 },
  },
  medicine: {
    name:                  { label: 'Name', type: 'string', required: true, max: 100 },
    generic_name:          { label: 'Generic name', type: 'string', max: 100 },
    category:              { label: 'Category', type: 'string', required: true, max: 50 },
    manufacturer:          { label: 'Manufacturer', type: 'string', max: 100 },
    unit_price:            { label: 'Unit price', type: 'decimal', required: true, min: 0.01 },
    requires_prescription: { label: 'Requires prescription', type: 'bool' },
    reorder_level:         { label: 'Reorder level', type: 'int', min: 0 },
  },
  stock_batch: {
    medicine_id:    { label: 'Medicine', type: 'int', required: true },
    supplier_id:    { label: 'Supplier', type: 'int', required: true },
    batch_no:       { label: 'Batch no', type: 'string', required: true, max: 30 },
    mfg_date:       { label: 'Mfg date', type: 'date', required: true },
    expiry_date:    { label: 'Expiry date', type: 'date', required: true },
    quantity:       { label: 'Quantity', type: 'int', required: true, min: 0 },
    purchase_price: { label: 'Purchase price', type: 'decimal', required: true, min: 0.01 },
  },
  customer: {
    name:  { label: 'Name', type: 'string', required: true, max: 100 },
    phone: { label: 'Phone', type: 'phone', required: true },
    email: { label: 'Email', type: 'email', max: 100 },
    dob:   { label: 'Date of birth', type: 'date' },
  },
};

// Returns a clean object containing only known fields; throws 400 with per-field errors
export function validate(table, body, { partial = false } = {}) {
  const rules = SCHEMAS[table];
  const out = {};
  const fields = {};
  for (const [key, r] of Object.entries(rules)) {
    let v = body[key];
    if (typeof v === 'string') v = v.trim();
    const empty = v === undefined || v === null || v === '';
    if (empty) {
      if (r.required && !partial) fields[key] = `${r.label} is required`;
      else if (!partial || key in body) out[key] = r.type === 'bool' ? false : null;
      continue;
    }
    switch (r.type) {
      case 'string':
        if (r.max && v.length > r.max) fields[key] = `${r.label} must be at most ${r.max} characters`;
        break;
      case 'phone':
        if (!/^\d{10}$/.test(v)) fields[key] = `${r.label} must be exactly 10 digits`;
        break;
      case 'email':
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) fields[key] = `${r.label} is not a valid email`;
        break;
      case 'int':
        if (!/^-?\d+$/.test(String(v))) { fields[key] = `${r.label} must be a whole number`; break; }
        v = Number(v);
        if (r.min !== undefined && v < r.min) fields[key] = `${r.label} must be at least ${r.min}`;
        break;
      case 'decimal':
        if (isNaN(Number(v))) { fields[key] = `${r.label} must be a number`; break; }
        v = Number(v);
        if (r.min !== undefined && v < r.min) fields[key] = `${r.label} must be greater than 0`;
        break;
      case 'date':
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v))) fields[key] = `${r.label} must be a valid date`;
        break;
      case 'bool':
        v = v === true || v === 1 || v === '1' || v === 'true';
        break;
    }
    out[key] = v;
  }
  if (Object.keys(fields).length) throw new AppError(400, Object.values(fields)[0], fields);
  return out;
}
