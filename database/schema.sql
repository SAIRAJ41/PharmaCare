-- PharmaCare: Pharmacy Management System
-- MySQL 8.0.16+ (CHECK constraints are enforced from 8.0.16)

DROP DATABASE IF EXISTS pharmacare;
CREATE DATABASE pharmacare;
USE pharmacare;

-- Suppliers who deliver stock
CREATE TABLE supplier (
  supplier_id INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  phone       VARCHAR(15)  NOT NULL UNIQUE,
  email       VARCHAR(100) UNIQUE,
  address     VARCHAR(255),
  CONSTRAINT chk_supplier_phone CHECK (phone REGEXP '^[0-9]{10}$')
);

-- Medicine catalogue (no stock / expiry here: that lives on the batch)
CREATE TABLE medicine (
  medicine_id           INT AUTO_INCREMENT PRIMARY KEY,
  name                  VARCHAR(100)  NOT NULL UNIQUE,
  generic_name          VARCHAR(100),
  category              VARCHAR(50)   NOT NULL,
  manufacturer          VARCHAR(100),
  unit_price            DECIMAL(10,2) NOT NULL,
  requires_prescription BOOLEAN       NOT NULL DEFAULT FALSE,
  reorder_level         INT           NOT NULL DEFAULT 10,
  CONSTRAINT chk_medicine_price   CHECK (unit_price > 0),
  CONSTRAINT chk_medicine_reorder CHECK (reorder_level >= 0)
);

-- One delivery of one medicine from one supplier; holds expiry + quantity
CREATE TABLE stock_batch (
  batch_id       INT AUTO_INCREMENT PRIMARY KEY,
  medicine_id    INT           NOT NULL,
  supplier_id    INT           NOT NULL,
  batch_no       VARCHAR(30)   NOT NULL,
  mfg_date       DATE          NOT NULL,
  expiry_date    DATE          NOT NULL,
  quantity       INT           NOT NULL,
  purchase_price DECIMAL(10,2) NOT NULL,
  CONSTRAINT uq_batch UNIQUE (medicine_id, batch_no),
  CONSTRAINT chk_batch_dates CHECK (expiry_date > mfg_date),
  CONSTRAINT chk_batch_qty   CHECK (quantity >= 0),
  CONSTRAINT chk_batch_price CHECK (purchase_price > 0),
  CONSTRAINT fk_batch_medicine FOREIGN KEY (medicine_id) REFERENCES medicine(medicine_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_batch_supplier FOREIGN KEY (supplier_id) REFERENCES supplier(supplier_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE customer (
  customer_id   INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  phone         VARCHAR(15)  NOT NULL UNIQUE,
  email         VARCHAR(100) UNIQUE,          -- unique: email is a login identifier
  dob           DATE,
  password_hash VARCHAR(255) NULL,            -- "salt:hash" (scrypt); NULL = added at counter, no online account yet
  CONSTRAINT chk_customer_phone CHECK (phone REGEXP '^[0-9]{10}$')
);

CREATE TABLE prescription (
  prescription_id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id     INT          NOT NULL,
  doctor_name     VARCHAR(100) NOT NULL,
  issue_date      DATE         NOT NULL,
  CONSTRAINT fk_presc_customer FOREIGN KEY (customer_id) REFERENCES customer(customer_id)
    ON DELETE CASCADE ON UPDATE CASCADE
);

-- Resolves M:N prescription <-> medicine
CREATE TABLE prescription_item (
  prescription_id INT         NOT NULL,
  medicine_id     INT         NOT NULL,
  dosage          VARCHAR(50) NOT NULL,
  quantity        INT         NOT NULL,
  PRIMARY KEY (prescription_id, medicine_id),
  CONSTRAINT chk_pitem_qty CHECK (quantity > 0),
  CONSTRAINT fk_pitem_presc FOREIGN KEY (prescription_id) REFERENCES prescription(prescription_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_pitem_medicine FOREIGN KEY (medicine_id) REFERENCES medicine(medicine_id)
    ON DELETE RESTRICT
);

-- Sale header; customer and prescription optional (walk-ins, OTC sales)
CREATE TABLE sale (
  sale_id         INT AUTO_INCREMENT PRIMARY KEY,
  customer_id     INT,
  prescription_id INT,
  sale_date       DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  payment_mode    VARCHAR(10) NOT NULL DEFAULT 'CASH',
  CONSTRAINT chk_sale_payment CHECK (payment_mode IN ('CASH', 'UPI', 'CARD')),
  CONSTRAINT fk_sale_customer FOREIGN KEY (customer_id) REFERENCES customer(customer_id)
    ON DELETE SET NULL,
  CONSTRAINT fk_sale_presc FOREIGN KEY (prescription_id) REFERENCES prescription(prescription_id)
    ON DELETE SET NULL
);

-- Resolves M:N sale <-> stock_batch (we sell from a specific batch)
CREATE TABLE sale_item (
  sale_id       INT           NOT NULL,
  batch_id      INT           NOT NULL,
  quantity      INT           NOT NULL,
  selling_price DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (sale_id, batch_id),
  CONSTRAINT chk_sitem_qty   CHECK (quantity > 0),
  CONSTRAINT chk_sitem_price CHECK (selling_price > 0),
  CONSTRAINT fk_sitem_sale  FOREIGN KEY (sale_id)  REFERENCES sale(sale_id) ON DELETE CASCADE,
  CONSTRAINT fk_sitem_batch FOREIGN KEY (batch_id) REFERENCES stock_batch(batch_id) ON DELETE RESTRICT
);

-- ---------- VIEWS ----------

-- Total sellable (non-expired) stock per medicine, with low-stock flag
CREATE VIEW v_stock_summary AS
SELECT m.medicine_id, m.name, m.category, m.unit_price, m.reorder_level, m.requires_prescription,
       COALESCE(SUM(CASE WHEN b.expiry_date > CURDATE() THEN b.quantity END), 0) AS total_stock,
       MIN(CASE WHEN b.expiry_date > CURDATE() AND b.quantity > 0 THEN b.expiry_date END) AS nearest_expiry,
       COALESCE(SUM(CASE WHEN b.expiry_date > CURDATE() THEN b.quantity END), 0) < m.reorder_level AS is_low_stock
FROM medicine m
LEFT JOIN stock_batch b ON b.medicine_id = m.medicine_id
GROUP BY m.medicine_id, m.name, m.category, m.unit_price, m.reorder_level, m.requires_prescription;

-- Batches with stock that expire within the next 30 days (or already expired)
CREATE VIEW v_expiring_soon AS
SELECT b.batch_id, b.batch_no, m.name AS medicine, s.name AS supplier,
       b.expiry_date, b.quantity, DATEDIFF(b.expiry_date, CURDATE()) AS days_left
FROM stock_batch b
JOIN medicine m ON m.medicine_id = b.medicine_id
JOIN supplier s ON s.supplier_id = b.supplier_id
WHERE b.quantity > 0 AND b.expiry_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY);

-- Sale totals (derived, so not stored on sale -> keeps 3NF)
CREATE VIEW v_sale_totals AS
SELECT s.sale_id, s.sale_date, s.payment_mode, s.customer_id, s.prescription_id,
       COALESCE(c.name, 'Walk-in') AS customer_name,
       COUNT(si.batch_id) AS item_count,
       COALESCE(SUM(si.quantity * si.selling_price), 0) AS total_amount
FROM sale s
LEFT JOIN customer c   ON c.customer_id = s.customer_id
LEFT JOIN sale_item si ON si.sale_id = s.sale_id
GROUP BY s.sale_id, s.sale_date, s.payment_mode, s.customer_id, s.prescription_id, c.name;
