-- PharmaCare: key SQL queries (each also used by an API / report screen)
USE pharmacare;

-- Q1. Low-stock medicines: non-expired stock below reorder level   [JOIN, GROUP BY, HAVING]
SELECT m.name, m.reorder_level, COALESCE(SUM(b.quantity), 0) AS stock
FROM medicine m
LEFT JOIN stock_batch b ON b.medicine_id = m.medicine_id AND b.expiry_date > CURDATE()
GROUP BY m.medicine_id, m.name, m.reorder_level
HAVING stock < m.reorder_level
ORDER BY stock;

-- Q2. Batches expiring in the next 30 days (or already expired) with stock   [JOIN, WHERE, ORDER BY]
SELECT b.batch_no, m.name AS medicine, s.name AS supplier, b.expiry_date, b.quantity,
       DATEDIFF(b.expiry_date, CURDATE()) AS days_left
FROM stock_batch b
JOIN medicine m ON m.medicine_id = b.medicine_id
JOIN supplier s ON s.supplier_id = b.supplier_id
WHERE b.quantity > 0 AND b.expiry_date <= CURDATE() + INTERVAL 30 DAY
ORDER BY b.expiry_date;

-- Q3. Top 5 best-selling medicines by units sold and revenue   [3-table JOIN, SUM, LIMIT]
SELECT m.name, SUM(si.quantity) AS units_sold, SUM(si.quantity * si.selling_price) AS revenue
FROM sale_item si
JOIN stock_batch b ON b.batch_id = si.batch_id
JOIN medicine m    ON m.medicine_id = b.medicine_id
GROUP BY m.medicine_id, m.name
ORDER BY units_sold DESC
LIMIT 5;

-- Q4. Monthly revenue, number of bills and average bill value   [GROUP BY, COUNT, SUM, AVG]
SELECT DATE_FORMAT(sale_date, '%Y-%m') AS month,
       COUNT(*) AS bills, SUM(total_amount) AS revenue, ROUND(AVG(total_amount), 2) AS avg_bill
FROM v_sale_totals
GROUP BY month
ORDER BY month;

-- Q5. Top 5 customers by total spending   [JOIN on view, GROUP BY, ORDER BY]
SELECT c.name, c.phone, COUNT(v.sale_id) AS visits, SUM(v.total_amount) AS total_spent
FROM customer c
JOIN v_sale_totals v ON v.customer_id = c.customer_id
GROUP BY c.customer_id, c.name, c.phone
ORDER BY total_spent DESC
LIMIT 5;

-- Q6. Medicines that have never been sold   [nested query, NOT IN]
SELECT m.name, m.category
FROM medicine m
WHERE m.medicine_id NOT IN (
  SELECT b.medicine_id FROM stock_batch b
  JOIN sale_item si ON si.batch_id = b.batch_id
);

-- Q7. Customers who spent more than the average customer   [nested aggregate in HAVING]
SELECT c.name, SUM(v.total_amount) AS total_spent
FROM customer c
JOIN v_sale_totals v ON v.customer_id = c.customer_id
GROUP BY c.customer_id, c.name
HAVING total_spent > (
  SELECT AVG(cust_total) FROM (
    SELECT SUM(total_amount) AS cust_total FROM v_sale_totals
    WHERE customer_id IS NOT NULL GROUP BY customer_id
  ) AS t
)
ORDER BY total_spent DESC;

-- Q8. Supplier-wise purchase summary   [JOIN, COUNT DISTINCT, SUM]
SELECT s.name AS supplier, COUNT(b.batch_id) AS batches,
       COUNT(DISTINCT b.medicine_id) AS medicines_supplied,
       COALESCE(SUM(b.quantity * b.purchase_price), 0) AS current_stock_value
FROM supplier s
LEFT JOIN stock_batch b ON b.supplier_id = s.supplier_id
GROUP BY s.supplier_id, s.name
ORDER BY current_stock_value DESC;

-- Q9. Category summary: medicine count, average price, total stock (only categories with > 1 medicine)
--                                                              [GROUP BY, AVG, HAVING]
SELECT category, COUNT(*) AS medicines, ROUND(AVG(unit_price), 2) AS avg_price, SUM(total_stock) AS stock
FROM v_stock_summary
GROUP BY category
HAVING COUNT(*) > 1
ORDER BY medicines DESC;

-- Q10. Full prescription details: patient, doctor, medicines, dosage   [4-table JOIN]
SELECT p.prescription_id, c.name AS patient, p.doctor_name, p.issue_date,
       m.name AS medicine, pi.dosage, pi.quantity
FROM prescription p
JOIN customer c           ON c.customer_id = p.customer_id
JOIN prescription_item pi ON pi.prescription_id = p.prescription_id
JOIN medicine m           ON m.medicine_id = pi.medicine_id
ORDER BY p.issue_date DESC, p.prescription_id;

-- Q11. Payment-mode summary   [GROUP BY, COUNT, SUM, AVG]
SELECT payment_mode, COUNT(*) AS bills, SUM(total_amount) AS revenue, ROUND(AVG(total_amount), 2) AS avg_bill
FROM v_sale_totals
GROUP BY payment_mode;

-- Q12. Compliance check: prescription-only medicines sold without a prescription   [EXISTS subquery]
SELECT s.sale_id, s.sale_date, m.name
FROM sale s
JOIN sale_item si  ON si.sale_id = s.sale_id
JOIN stock_batch b ON b.batch_id = si.batch_id
JOIN medicine m    ON m.medicine_id = b.medicine_id
WHERE m.requires_prescription = TRUE
  AND NOT EXISTS (SELECT 1 FROM prescription p WHERE p.prescription_id = s.prescription_id);

-- Q13. Multi-criteria search (example used by the Search screen)   [WHERE with LIKE + ranges]
SELECT name, category, unit_price, total_stock
FROM v_stock_summary
WHERE (name LIKE '%ta%' OR category LIKE '%ta%')
  AND category = 'Cardiac'
  AND unit_price BETWEEN 0 AND 300
ORDER BY unit_price;

-- ---------- DML examples (what the forms run) ----------
-- INSERT
INSERT INTO customer (name, phone, email) VALUES ('Demo Customer', '9000000001', 'demo@example.com');
-- UPDATE
UPDATE medicine SET unit_price = 34.00 WHERE name = 'Dolo 650 Tablet';
-- DELETE
DELETE FROM customer WHERE phone = '9000000001';
UPDATE medicine SET unit_price = 32.00 WHERE name = 'Dolo 650 Tablet';
