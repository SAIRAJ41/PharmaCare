// Turns MySQL / validation errors into clear JSON messages for the UI

export class AppError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

// Friendly messages for each named CHECK constraint in schema.sql
const CHECK_MESSAGES = {
  chk_supplier_phone: 'Phone must be exactly 10 digits',
  chk_customer_phone: 'Phone must be exactly 10 digits',
  chk_medicine_price: 'Unit price must be greater than 0',
  chk_medicine_reorder: 'Reorder level cannot be negative',
  chk_batch_dates: 'Expiry date must be after manufacturing date',
  chk_batch_qty: 'Quantity cannot be negative',
  chk_batch_price: 'Purchase price must be greater than 0',
  chk_pitem_qty: 'Prescribed quantity must be greater than 0',
  chk_sale_payment: 'Payment mode must be CASH, UPI or CARD',
  chk_sitem_qty: 'Sold quantity must be greater than 0',
  chk_sitem_price: 'Selling price must be greater than 0',
};

const TABLE_LABELS = {
  stock_batch: 'stock batches', sale_item: 'sales', sale: 'sales',
  prescription: 'prescriptions', prescription_item: 'prescriptions',
};

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message, fields: err.fields });
  }

  const body = { sqlCode: err.code, sqlErrno: err.errno };
  switch (err.errno) {
    case 1062: { // duplicate key
      const key = (err.sqlMessage.match(/for key '(?:\w+\.)?(\w+)'/) || [])[1] || 'value';
      const field = key === 'uq_batch' ? 'batch number for this medicine' : key;
      return res.status(409).json({ ...body, error: `Duplicate entry: this ${field} already exists` });
    }
    case 1451: { // delete blocked by FK (RESTRICT)
      const t = (err.sqlMessage.match(/`\w+`\.`(\w+)`/) || [])[1];
      return res.status(409).json({ ...body, error: `Cannot delete: this record is used in ${TABLE_LABELS[t] || t || 'other records'}` });
    }
    case 1452: // FK target missing
      return res.status(400).json({ ...body, error: 'Selected related record does not exist' });
    case 3819: { // CHECK constraint failed
      const name = (err.sqlMessage.match(/'(\w+)'/) || [])[1];
      return res.status(400).json({ ...body, error: CHECK_MESSAGES[name] || `Constraint ${name} violated` });
    }
    case 1048: // NOT NULL
      return res.status(400).json({ ...body, error: `${(err.sqlMessage.match(/'(\w+)'/) || [])[1]} is required` });
    case 1292: case 1366: // bad date / bad number
      return res.status(400).json({ ...body, error: 'Invalid value type: check dates and numbers' });
    default:
      console.error(err);
      return res.status(500).json({ ...body, error: 'Server error: ' + (err.sqlMessage || err.message) });
  }
}

// Async route wrapper so thrown errors reach errorHandler
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
