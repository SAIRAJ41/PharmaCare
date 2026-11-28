# PharmaCare: Pharmacy Management System

DBMS course project · React + Node.js/Express + MySQL 8

- **Admin panel** (`/admin`): Dashboard, Medicines, Stock Batches, Suppliers, Customers, Prescriptions, Sales & Billing, Reports
- **Customer storefront** (`/`): browse/search medicines, cart, login with phone or email + password, place order (with prescription check), order history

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

Reset all data at any time by re-running `schema.sql` then `seed.sql`.

## Logins

There is **one login box for everyone**: store header → **Login / Register** → Login tab
(one "Phone number or email" field + password). The server decides the role.

| Who | Type in the same field | Password | After login |
|---|---|---|---|
| Admin (single account, no table) | username `admin` | `admin123` | goes to `/admin` |
| Customer | `9876500001` **or** `rahul.naik@gmail.com` | `pass123` | stays in the store, header shows **Hello, Rahul ▾** |

- The store has no visible admin link. Opening any `/admin` URL while logged out redirects to `/?login=1`, which opens the login box.
  A logged-in admin sees **Hello, Pharmacist ▾** in the store (Admin Panel / Logout).
- One endpoint, `POST /api/auth/login { identifier, password }`. Any wrong login, for either role, returns the same
  **401 "Invalid credentials"**, so it never reveals whether the admin username exists.
- Only one session at a time: logging in as admin logs the customer out, and vice versa.

- Admin credentials come from `server/.env` (`ADMIN_USERNAME`, `ADMIN_PASSWORD`; defaults `admin` / `admin123`). `AUTH_SECRET` signs the login tokens.
  `.env.example` ships with placeholder values. Set your own in `.env`, which is git-ignored.
- All seed customers use the demo password `pass123`, except **Pradeep Gaonkar (9876500003)** and **Neha Parab (9876500006)**,
  who were added at the counter and have no online account yet.
- **Account activation:** log in with 9876500003 → *"No online account yet…"* → the Register tab opens with that phone →
  set a password → the **existing** customer row is activated (same id, prescriptions and bills kept, no duplicate row).
- Passwords are hashed with Node's built-in `crypto.scrypt` + a random salt, stored as `salt:hash` in `customer.password_hash`
  (`NULL` = no online account). The hash is never returned by any API. Admin → Customers shows an **Online account** Yes/No column instead.
- Login returns an HMAC-SHA256 signed token (valid 8 hours), sent as `Authorization: Bearer …`. All admin APIs require the admin token.
  Customer routes (`/api/store/me/orders`, `/api/store/me/prescriptions`, `POST /api/store/orders`) use the customer id from the token,
  never from the URL or body.

## Requirement checklist

| Requirement | Where |
|---|---|
| 8 related tables, PK/FK, ON DELETE CASCADE / RESTRICT / SET NULL | `schema.sql` |
| NOT NULL, UNIQUE (incl. `customer.email`, used for login), CHECK (11 named), DEFAULT | `schema.sql` |
| 3 views | `v_stock_summary`, `v_expiring_soon`, `v_sale_totals` |
| 50+ records | `seed.sql` (138) |
| 10+ queries: JOIN, nested, aggregate, GROUP BY, HAVING, ORDER BY | `queries.sql`, Reports screen |
| 5+ forms with full CRUD | Medicines, Batches, Suppliers, Customers, Prescriptions, Sales |
| Multi-criteria search, date/status/category filters | Filter bar on every admin screen |
| Totals & averages | Table footers, Dashboard, Reports |
| Login: one shared login for admin + customer (hashed passwords in `customer.password_hash`) | `server/auth.js`, `server/routes/auth.js`, store login modal |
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
| Login with `admin` + a wrong password, or a wrong customer password / unknown phone | "Invalid credentials" (401, same message for all) | Server |
| Open `/admin` (or an admin API) without logging in | "Please log in as admin" (401) → redirected to the store with the login box open | Server middleware + client |
| Store login with 9876500003 | "No online account yet. Please register with this phone number." (403) | Server |
| Register with phone 9876500001 | "An account with this phone already exists. Please log in." (409) | Server |
| Register with an email that's already used | "Duplicate entry: this email already exists" (`ER_DUP_ENTRY`) | MySQL UNIQUE |
| Register with mismatched passwords | "Passwords do not match" | Client + server |
