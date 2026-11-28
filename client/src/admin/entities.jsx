import { inr, fmtDate } from '../api';
import { StockChip } from '../components/ui';

const CATEGORIES = ['Fever & Pain', 'Antibiotics', 'Gastro', 'Allergy', 'Diabetes', 'Cardiac', 'Vitamins', 'Cough & Cold', 'First Aid']
  .map((c) => ({ value: c, label: c }));
const yesNo = [{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }];

// Screen configs: one per simple ERD entity
export const medicineCfg = {
  title: 'Medicines', singular: 'Medicine', subtitle: 'Medicine catalogue with live stock from all non-expired batches',
  endpoint: '/medicines', pk: 'medicine_id', labelKey: 'name', searchPlaceholder: 'Search name, generic name or manufacturer…',
  filters: [
    { key: 'category', label: 'Category', options: CATEGORIES },
    { key: 'rx', label: 'Rx only', options: yesNo },
    { key: 'low_stock', label: 'Low stock', options: yesNo },
    { key: 'min_price', label: 'Min ₹', type: 'number' },
    { key: 'max_price', label: 'Max ₹', type: 'number' },
  ],
  columns: [
    { key: 'name', label: 'Medicine', render: (r) => <><b>{r.name}</b><div className="muted" style={{ fontSize: 12 }}>{r.generic_name}</div></> },
    { key: 'category', label: 'Category' },
    { key: 'manufacturer', label: 'Manufacturer' },
    { key: 'requires_prescription', label: 'Rx', render: (r) => r.requires_prescription ? <span className="chip rx">Rx</span> : <span className="chip info">OTC</span> },
    { key: 'unit_price', label: 'Price', num: true, render: (r) => inr(r.unit_price) },
    { key: 'total_stock', label: 'Stock', num: true, render: (r) => <span style={{ color: r.is_low_stock ? 'var(--danger)' : undefined, fontWeight: 700 }}>{r.total_stock}{r.is_low_stock ? ' ⚠' : ''}</span> },
    { key: 'nearest_expiry', label: 'Nearest expiry', render: (r) => fmtDate(r.nearest_expiry) },
  ],
  fields: [
    { key: 'name', label: 'Medicine name', required: true, max: 100, full: true, placeholder: 'e.g. Dolo 650 Tablet' },
    { key: 'generic_name', label: 'Generic name', max: 100, placeholder: 'e.g. Paracetamol 650mg' },
    { key: 'category', label: 'Category', type: 'select', required: true, options: CATEGORIES },
    { key: 'manufacturer', label: 'Manufacturer', max: 100 },
    { key: 'unit_price', label: 'Unit price (₹)', type: 'money', required: true },
    { key: 'reorder_level', label: 'Reorder level', type: 'int', default: 10 },
    { key: 'requires_prescription', label: 'Requires prescription (Rx)', type: 'bool' },
  ],
};

export const supplierCfg = {
  title: 'Suppliers', singular: 'Supplier', subtitle: 'Distributors who deliver stock batches',
  endpoint: '/suppliers', pk: 'supplier_id', labelKey: 'name', searchPlaceholder: 'Search name, phone, email or city…',
  columns: [
    { key: 'name', label: 'Supplier', render: (r) => <b>{r.name}</b> },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'address', label: 'Address' },
    { key: 'batch_count', label: 'Batches', num: true },
    { key: 'stock_value', label: 'Stock value', num: true, render: (r) => inr(r.stock_value) },
  ],
  footer: (rows) => <><td colSpan={4}>Total</td><td className="num">{rows.reduce((s, r) => s + r.batch_count, 0)}</td>
    <td className="num">{inr(rows.reduce((s, r) => s + r.stock_value, 0))}</td><td /></>,
  fields: [
    { key: 'name', label: 'Supplier name', required: true, max: 100, full: true },
    { key: 'phone', label: 'Phone', type: 'phone', required: true, placeholder: '10 digits' },
    { key: 'email', label: 'Email', type: 'email', max: 100 },
    { key: 'address', label: 'Address', max: 255, full: true },
  ],
};

export const customerCfg = {
  title: 'Customers', singular: 'Customer', subtitle: 'Registered customers and their purchase history',
  endpoint: '/customers', pk: 'customer_id', labelKey: 'name', searchPlaceholder: 'Search name, phone or email…',
  columns: [
    { key: 'name', label: 'Customer', render: (r) => <b>{r.name}</b> },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'dob', label: 'Date of birth', render: (r) => fmtDate(r.dob) },
    { key: 'has_account', label: 'Online account', render: (r) => (r.has_account ? <span className="chip ok">Yes</span> : <span className="chip warn">No</span>) },
    { key: 'visits', label: 'Bills', num: true },
    { key: 'total_spent', label: 'Total spent', num: true, render: (r) => inr(r.total_spent) },
  ],
  footer: (rows) => <><td colSpan={5}>Total / average per customer</td><td className="num">{rows.reduce((s, r) => s + r.visits, 0)}</td>
    <td className="num">{inr(rows.reduce((s, r) => s + r.total_spent, 0))} / {inr(rows.reduce((s, r) => s + r.total_spent, 0) / rows.length)}</td><td /></>,
  fields: [
    { key: 'name', label: 'Full name', required: true, max: 100, full: true },
    { key: 'phone', label: 'Phone', type: 'phone', required: true, placeholder: '10 digits' },
    { key: 'email', label: 'Email', type: 'email', max: 100 },
    { key: 'dob', label: 'Date of birth', type: 'date' },
  ],
  extraValidate: (v) => (v.dob && v.dob > new Date().toISOString().slice(0, 10) ? { dob: 'Date of birth cannot be in the future' } : {}),
};

export const batchCfg = {
  title: 'Stock Batches', singular: 'Batch', subtitle: 'Each delivery of a medicine, with its own expiry date and quantity',
  endpoint: '/batches', pk: 'batch_id', labelKey: 'batch_no', searchPlaceholder: 'Search batch no, medicine or supplier…',
  filters: [
    { key: 'status', label: 'Status', options: [{ value: 'OK', label: 'Good' }, { value: 'EXPIRING', label: 'Expiring ≤ 30 days' }, { value: 'EXPIRED', label: 'Expired' }] },
    { key: 'supplier_id', label: 'Supplier', optionsFrom: { url: '/suppliers', value: 'supplier_id', label: 'name' } },
    { key: 'from', label: 'Expiry from', type: 'date' },
    { key: 'to', label: 'Expiry to', type: 'date' },
  ],
  columns: [
    { key: 'batch_no', label: 'Batch', render: (r) => <b>{r.batch_no}</b> },
    { key: 'medicine_name', label: 'Medicine' },
    { key: 'supplier_name', label: 'Supplier' },
    { key: 'mfg_date', label: 'Mfg', render: (r) => fmtDate(r.mfg_date) },
    { key: 'expiry_date', label: 'Expiry', render: (r) => fmtDate(r.expiry_date) },
    { key: 'status', label: 'Status', render: (r) => <StockChip status={r.status} days={r.days_left} /> },
    { key: 'quantity', label: 'Qty', num: true },
    { key: 'purchase_price', label: 'Cost', num: true, render: (r) => inr(r.purchase_price) },
  ],
  footer: (rows) => <><td colSpan={6}>Total units / stock value</td><td className="num">{rows.reduce((s, r) => s + r.quantity, 0)}</td>
    <td className="num">{inr(rows.reduce((s, r) => s + r.quantity * r.purchase_price, 0))}</td><td /></>,
  fields: [
    { key: 'medicine_id', label: 'Medicine', required: true, optionsFrom: { url: '/medicines', value: 'medicine_id', label: 'name' } },
    { key: 'supplier_id', label: 'Supplier', required: true, optionsFrom: { url: '/suppliers', value: 'supplier_id', label: 'name' } },
    { key: 'batch_no', label: 'Batch number', required: true, max: 30 },
    { key: 'quantity', label: 'Quantity', type: 'int', required: true },
    { key: 'mfg_date', label: 'Manufacturing date', type: 'date', required: true },
    { key: 'expiry_date', label: 'Expiry date', type: 'date', required: true },
    { key: 'purchase_price', label: 'Purchase price (₹)', type: 'money', required: true },
  ],
  extraValidate: (v) => (v.mfg_date && v.expiry_date && v.expiry_date <= v.mfg_date ? { expiry_date: 'Expiry must be after manufacturing date' } : {}),
};
