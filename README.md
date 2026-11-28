# PharmaCare: Pharmacy Management System

DBMS course project · React + Node.js/Express + MySQL 8

- **Admin panel** (`/admin`): Dashboard, Medicines, Stock Batches, Suppliers, Customers, Prescriptions, Sales & Billing, Reports
- **Customer storefront** (`/`): browse/search medicines, cart, phone login, place order (with prescription check), order history

## Folder structure

```
pharmacare/
├── database/
│   ├── schema.sql     CREATE DATABASE, 8 tables (PK/FK/NOT NULL/UNIQUE/CHECK/DEFAULT), 3 views
│   ├── seed.sql       138 sample rows (dates relative to today, so reports always show data)
│   └── queries.sql    13 report queries + INSERT/UPDATE/DELETE examples
├── server/            Express API (mysql2, raw SQL, no ORM)
├── client/            React (Vite) frontend
└── docs/              ER diagram + relational schema (PNG/SVG)
```

## Setup (Windows / Mac / Linux)

Requirements: **Node.js 18+** and **MySQL 8.0.16+** (older versions don't enforce CHECK constraints).

```bash
# 1. Database
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql

# 2. Backend  (terminal 1)
cd server
copy .env.example .env        # Mac/Linux: cp .env.example .env
#   -> open .env and set DB_PASSWORD to your MySQL root password
npm install
npm start                     # http://localhost:5000/api/health should return ok

# 3. Frontend (terminal 2)
cd client
npm install
npm run dev                   # open http://localhost:5173
```

Demo store login: phone **9876500001** (Rahul Naik, has 2 prescriptions).
Reset all data at any time by re-running `schema.sql` then `seed.sql`.

## Requirement checklist

| Requirement | Where |
|---|---|
| 8 related tables, PK/FK, ON DELETE CASCADE / RESTRICT / SET NULL | `schema.sql` |
| NOT NULL, UNIQUE, CHECK (11 named), DEFAULT | `schema.sql` |
| 3 views | `v_stock_summary`, `v_expiring_soon`, `v_sale_totals` |
| 50+ records | `seed.sql` (138) |
| 10+ queries: JOIN, nested, aggregate, GROUP BY, HAVING, ORDER BY | `queries.sql`, Reports screen |
| 5+ forms with full CRUD | Medicines, Batches, Suppliers, Customers, Prescriptions, Sales |
| Multi-criteria search, date/status/category filters | Filter bar on every admin screen |
| Totals & averages | Table footers, Dashboard, Reports |
| Report across multiple tables | Prescription details (4 tables), Top medicines (3 tables) |
| Validation + error handling | Client checks → server checks → MySQL constraints, mapped to friendly messages |

## Key design points (viva)

- **Expiry is on `stock_batch`, not `medicine`**: one medicine arrives in many batches with different expiry dates.
- **`sale_item` references a batch**, so every sale is traceable to the exact batch sold.
- **FEFO (First Expiry, First Out)**: a sale locks usable batches (`SELECT … FOR UPDATE`) and takes stock from the earliest-expiring batch first, all inside one **transaction**; any failure rolls everything back.
- **Prescription-only medicines** can't be sold unless a prescription for that customer lists them.
- **`total_amount` is not stored**: it is derived in `v_sale_totals` (keeps the schema in 3NF).
- **Cancelling a sale** returns its quantities to the original batches.

## Error handling demo (for report screenshots)

| Try this | Message | Layer |
|---|---|---|
| Save empty customer form | "Full name is required" | Client |
| Add customer with phone 9876500001 | "Duplicate entry: this phone already exists" (`ER_DUP_ENTRY`) | MySQL UNIQUE |
| Delete a supplier / medicine that has batches | "Cannot delete: this record is used in stock batches" (`ER_ROW_IS_REFERENCED_2`) | MySQL FK RESTRICT |
| Batch with expiry before mfg date (via API) | "Expiry date must be after manufacturing date" (`ER_CHECK_CONSTRAINT_VIOLATED`) | MySQL CHECK |
| Sell Telma 40 without prescription | "Telma 40 Tablet requires a valid prescription…" | Server rule |
| Sell more than stock | "Insufficient stock for …" | Server + transaction rollback |
