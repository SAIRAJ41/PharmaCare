-- PharmaCare seed data: 138 rows across 8 tables
-- Dates are relative to CURDATE() so expiry / low-stock reports always show results.
USE pharmacare;

INSERT INTO supplier (supplier_id, name, phone, email, address) VALUES
(1, 'Konkan Pharma Distributors',  '9822011101', 'orders@konkanpharma.in',  'Panaji, Goa'),
(2, 'Mandovi Medical Agencies',    '9822011102', 'sales@mandovimed.in',     'Porvorim, Goa'),
(3, 'Zuari Healthcare Supplies',   '9822011103', 'contact@zuarihealth.in',  'Vasco da Gama, Goa'),
(4, 'Sahyadri Drug House',         '9822011104', 'info@sahyadridrug.in',    'Ponda, Goa'),
(5, 'Western Ghats Pharma',        '9822011105', 'supply@wgpharma.in',      'Margao, Goa'),
(6, 'Ponda Medico Traders',        '9822011106', 'ponda.medico@gmail.com',  'Farmagudi, Ponda, Goa'),
(7, 'Margao Medical Distributors', '9822011107', 'mmd@margaomed.in',        'Margao, Goa'),
(8, 'Mapusa Pharma Link',          '9822011108', NULL,                      'Mapusa, Goa');

INSERT INTO medicine (medicine_id, name, generic_name, category, manufacturer, unit_price, requires_prescription, reorder_level) VALUES
(1,  'Dolo 650 Tablet',          'Paracetamol 650mg',               'Fever & Pain', 'Micro Labs',     32.00,  FALSE, 50),
(2,  'Crocin Advance Tablet',    'Paracetamol 500mg',               'Fever & Pain', 'GSK',            30.00,  FALSE, 30),
(3,  'Azithral 500 Tablet',      'Azithromycin 500mg',              'Antibiotics',  'Alembic',        119.00, TRUE,  10),
(4,  'Augmentin 625 Duo Tablet', 'Amoxicillin + Clavulanic Acid',   'Antibiotics',  'GSK',            204.00, TRUE,  10),
(5,  'Pan 40 Tablet',            'Pantoprazole 40mg',               'Gastro',       'Alkem',          155.00, TRUE,  20),
(6,  'Digene Gel Mint',          'Antacid + Simethicone',           'Gastro',       'Abbott',         125.00, FALSE, 15),
(7,  'Cetzine 10mg Tablet',      'Cetirizine 10mg',                 'Allergy',      'GSK',            24.00,  FALSE, 20),
(8,  'Allegra 120mg Tablet',     'Fexofenadine 120mg',              'Allergy',      'Sanofi',         214.00, FALSE, 10),
(9,  'Glycomet 500 Tablet',      'Metformin 500mg',                 'Diabetes',     'USV',            35.00,  TRUE,  40),
(10, 'Telma 40 Tablet',          'Telmisartan 40mg',                'Cardiac',      'Glenmark',       225.00, TRUE,  20),
(11, 'Ecosprin 75 Tablet',       'Aspirin 75mg',                    'Cardiac',      'USV',            6.00,   TRUE,  30),
(12, 'Shelcal 500 Tablet',       'Calcium + Vitamin D3',            'Vitamins',     'Torrent',        125.00, FALSE, 15),
(13, 'Becosules Capsule',        'Vitamin B-Complex + C',           'Vitamins',     'Pfizer',         48.00,  FALSE, 20),
(14, 'Limcee 500mg Tablet',      'Vitamin C 500mg',                 'Vitamins',     'Abbott',         27.00,  FALSE, 30),
(15, 'Benadryl Cough Syrup',     'Diphenhydramine',                 'Cough & Cold', 'Johnson & Johnson', 135.00, FALSE, 10),
(16, 'Vicks Action 500 Tablet',  'Paracetamol + Phenylephrine',     'Cough & Cold', 'Procter & Gamble', 52.00, FALSE, 20),
(17, 'Electral ORS Powder',      'Oral Rehydration Salts',          'First Aid',    'FDC',            24.00,  FALSE, 40),
(18, 'Betadine 5% Ointment',     'Povidone Iodine',                 'First Aid',    'Win-Medicare',   125.00, FALSE, 10),
(19, 'Volini Pain Relief Gel',   'Diclofenac + Methyl Salicylate',  'Fever & Pain', 'Sun Pharma',     185.00, FALSE, 10),
(20, 'Montair LC Tablet',        'Montelukast + Levocetirizine',    'Allergy',      'Cipla',          248.00, TRUE,  10);

-- Some batches are deliberately expiring soon / expired / low, to make reports meaningful
INSERT INTO stock_batch (batch_id, medicine_id, supplier_id, batch_no, mfg_date, expiry_date, quantity, purchase_price) VALUES
(1,  1,  1, 'DL2401', CURDATE() - INTERVAL 300 DAY, CURDATE() + INTERVAL 400 DAY, 120, 22.00),
(2,  1,  2, 'DL2409', CURDATE() - INTERVAL 60 DAY,  CURDATE() + INTERVAL 640 DAY, 200, 22.50),
(3,  2,  1, 'CR2402', CURDATE() - INTERVAL 200 DAY, CURDATE() + INTERVAL 15 DAY,  40,  20.00),
(4,  2,  3, 'CR2410', CURDATE() - INTERVAL 30 DAY,  CURDATE() + INTERVAL 700 DAY, 80,  21.00),
(5,  3,  2, 'AZ2403', CURDATE() - INTERVAL 250 DAY, CURDATE() + INTERVAL 200 DAY, 6,   95.00),
(6,  4,  4, 'AU2405', CURDATE() - INTERVAL 180 DAY, CURDATE() + INTERVAL 25 DAY,  8,   160.00),
(7,  5,  1, 'PN2404', CURDATE() - INTERVAL 220 DAY, CURDATE() + INTERVAL 300 DAY, 90,  110.00),
(8,  6,  5, 'DG2406', CURDATE() - INTERVAL 150 DAY, CURDATE() + INTERVAL 210 DAY, 35,  95.00),
(9,  7,  3, 'CT2401', CURDATE() - INTERVAL 330 DAY, CURDATE() - INTERVAL 5 DAY,   18,  18.00),
(10, 7,  3, 'CT2410', CURDATE() - INTERVAL 40 DAY,  CURDATE() + INTERVAL 500 DAY, 60,  18.00),
(11, 8,  6, 'AL2407', CURDATE() - INTERVAL 120 DAY, CURDATE() + INTERVAL 450 DAY, 45,  160.00),
(12, 9,  4, 'GM2402', CURDATE() - INTERVAL 260 DAY, CURDATE() + INTERVAL 12 DAY,  30,  28.00),
(13, 9,  4, 'GM2409', CURDATE() - INTERVAL 70 DAY,  CURDATE() + INTERVAL 620 DAY, 150, 28.00),
(14, 10, 2, 'TL2405', CURDATE() - INTERVAL 170 DAY, CURDATE() + INTERVAL 380 DAY, 70,  170.00),
(15, 11, 5, 'EC2408', CURDATE() - INTERVAL 100 DAY, CURDATE() + INTERVAL 520 DAY, 110, 4.00),
(16, 12, 7, 'SH2406', CURDATE() - INTERVAL 140 DAY, CURDATE() + INTERVAL 400 DAY, 55,  95.00),
(17, 13, 7, 'BC2407', CURDATE() - INTERVAL 110 DAY, CURDATE() + INTERVAL 28 DAY,  25,  35.00),
(18, 14, 8, 'LM2409', CURDATE() - INTERVAL 60 DAY,  CURDATE() + INTERVAL 540 DAY, 100, 20.00),
(19, 15, 6, 'BN2404', CURDATE() - INTERVAL 210 DAY, CURDATE() + INTERVAL 160 DAY, 22,  105.00),
(20, 16, 8, 'VK2408', CURDATE() - INTERVAL 90 DAY,  CURDATE() + INTERVAL 600 DAY, 75,  40.00),
(21, 17, 5, 'EL2410', CURDATE() - INTERVAL 45 DAY,  CURDATE() + INTERVAL 700 DAY, 130, 18.00),
(22, 18, 1, 'BT2403', CURDATE() - INTERVAL 240 DAY, CURDATE() + INTERVAL 330 DAY, 15,  95.00),
(23, 19, 6, 'VO2405', CURDATE() - INTERVAL 175 DAY, CURDATE() + INTERVAL 420 DAY, 20,  140.00),
(24, 20, 2, 'MT2406', CURDATE() - INTERVAL 150 DAY, CURDATE() + INTERVAL 390 DAY, 4,   190.00),
(25, 5,  8, 'PN2410', CURDATE() - INTERVAL 20 DAY,  CURDATE() + INTERVAL 720 DAY, 60,  108.00),
(26, 10, 4, 'TL2410', CURDATE() - INTERVAL 25 DAY,  CURDATE() + INTERVAL 710 DAY, 40,  168.00),
(27, 12, 3, 'SH2410', CURDATE() - INTERVAL 15 DAY,  CURDATE() + INTERVAL 730 DAY, 35,  94.00),
(28, 3,  4, 'AZ2310', CURDATE() - INTERVAL 400 DAY, CURDATE() - INTERVAL 20 DAY,  12,  95.00),
(29, 16, 1, 'VK2402', CURDATE() - INTERVAL 280 DAY, CURDATE() + INTERVAL 8 DAY,   10,  40.00),
(30, 14, 3, 'LM2403', CURDATE() - INTERVAL 230 DAY, CURDATE() + INTERVAL 170 DAY, 0,   20.00);

INSERT INTO customer (customer_id, name, phone, email, dob) VALUES
(1,  'Rahul Naik',       '9876500001', 'rahul.naik@gmail.com',     '1985-04-12'),
(2,  'Sushma Kamat',     '9876500002', 'sushma.k@gmail.com',       '1962-09-03'),
(3,  'Pradeep Gaonkar',  '9876500003', NULL,                       '1990-01-25'),
(4,  'Anjali Dessai',    '9876500004', 'anjali.dessai@yahoo.com',  '1978-11-30'),
(5,  'Vishal Shetye',    '9876500005', 'vishal.shetye@gmail.com',  '1995-06-18'),
(6,  'Neha Parab',       '9876500006', NULL,                       '2001-02-14'),
(7,  'Mahesh Fernandes', '9876500007', 'mahesh.f@outlook.com',     '1958-08-22'),
(8,  'Priyanka Sawant',  '9876500008', 'priyanka.s@gmail.com',     '1988-12-05'),
(9,  'Gaurish Kerkar',   '9876500009', NULL,                       '1970-03-09'),
(10, 'Ashwini Volvoikar','9876500010', 'ashwini.v@gmail.com',      '1999-07-27'),
(11, 'Rohit Pai',        '9876500011', 'rohit.pai@gmail.com',      '1993-10-11'),
(12, 'Leena D''Souza',   '9876500012', 'leena.dsouza@gmail.com',   '1982-05-16');

-- Demo password for online accounts: pass123 (customers 3 and 6 have none, to demo activation)
UPDATE customer
SET password_hash = '0d08c5395a53469950d034c46d7523ca:765c6d27a4246c4ad43d92bb54e9d7576f80e05932e9f905d4d2ce0bab6f3471227f1c2fb4d62ddd3b266c5b594109673b539966f2c192990060c357a582a3fc'
WHERE customer_id NOT IN (3, 6);

INSERT INTO prescription (prescription_id, customer_id, doctor_name, issue_date) VALUES
(1, 1, 'Dr. Anil Naik',     CURDATE() - INTERVAL 40 DAY),
(2, 2, 'Dr. Priya Kamat',   CURDATE() - INTERVAL 35 DAY),
(3, 4, 'Dr. Anil Naik',     CURDATE() - INTERVAL 28 DAY),
(4, 5, 'Dr. Rohan Prabhu',  CURDATE() - INTERVAL 20 DAY),
(5, 7, 'Dr. Sneha Desai',   CURDATE() - INTERVAL 14 DAY),
(6, 3, 'Dr. Priya Kamat',   CURDATE() - INTERVAL 10 DAY),
(7, 9, 'Dr. Rohan Prabhu',  CURDATE() - INTERVAL 6 DAY),
(8, 1, 'Dr. Sneha Desai',   CURDATE() - INTERVAL 2 DAY);

INSERT INTO prescription_item (prescription_id, medicine_id, dosage, quantity) VALUES
(1, 3,  '1-0-0 for 3 days',   3),
(1, 5,  '1-0-0 before food',  10),
(2, 9,  '1-0-1 after food',   30),
(2, 10, '1-0-0',              15),
(3, 4,  '1-0-1 for 5 days',   10),
(4, 20, '0-0-1 at night',     10),
(5, 10, '1-0-0',              30),
(5, 11, '0-1-0 after food',   30),
(6, 3,  '1-0-0 for 3 days',   3),
(7, 5,  '1-0-0 before food',  15),
(7, 9,  '1-0-1 after food',   30),
(8, 5,  '1-0-0 before food',  5);

INSERT INTO sale (sale_id, customer_id, prescription_id, sale_date, payment_mode) VALUES
(1,  1,    1,    NOW() - INTERVAL 39 DAY, 'UPI'),
(2,  2,    2,    NOW() - INTERVAL 34 DAY, 'CASH'),
(3,  NULL, NULL, NOW() - INTERVAL 30 DAY, 'CASH'),
(4,  3,    NULL, NOW() - INTERVAL 27 DAY, 'UPI'),
(5,  4,    3,    NOW() - INTERVAL 27 DAY, 'CARD'),
(6,  5,    4,    NOW() - INTERVAL 19 DAY, 'UPI'),
(7,  6,    NULL, NOW() - INTERVAL 18 DAY, 'CASH'),
(8,  7,    5,    NOW() - INTERVAL 13 DAY, 'CARD'),
(9,  NULL, NULL, NOW() - INTERVAL 12 DAY, 'CASH'),
(10, 8,    NULL, NOW() - INTERVAL 9 DAY,  'UPI'),
(11, 3,    6,    NOW() - INTERVAL 9 DAY,  'UPI'),
(12, 9,    7,    NOW() - INTERVAL 5 DAY,  'CASH'),
(13, 10,   NULL, NOW() - INTERVAL 4 DAY,  'UPI'),
(14, 2,    NULL, NOW() - INTERVAL 60 DAY, 'CASH'),
(15, 11,   NULL, NOW() - INTERVAL 1 DAY,  'UPI'),
(16, 12,   NULL, NOW() - INTERVAL 55 DAY, 'UPI'),
(17, 5,    NULL, NOW() - INTERVAL 70 DAY, 'CASH'),
(18, 1,    8,    NOW() - INTERVAL 1 DAY,  'CARD');

INSERT INTO sale_item (sale_id, batch_id, quantity, selling_price) VALUES
(1,  5,  3,  119.00), (1,  7,  10, 155.00),
(2,  13, 30, 35.00),  (2,  14, 15, 225.00),
(3,  1,  2,  32.00),
(4,  11, 1,  214.00), (4,  10, 2,  24.00),
(5,  6,  10, 204.00),
(6,  24, 10, 248.00),
(7,  20, 2,  52.00),  (7,  19, 1,  135.00),
(8,  14, 30, 225.00), (8,  15, 30, 6.00),
(9,  21, 5,  24.00),
(10, 16, 1,  125.00), (10, 18, 3,  27.00),
(11, 5,  3,  119.00),
(12, 25, 15, 155.00), (12, 13, 30, 35.00),
(13, 2,  3,  32.00),  (13, 8,  1,  125.00),
(14, 1,  2,  32.00),  (14, 3,  1,  30.00),
(15, 2,  1,  32.00),  (15, 17, 2,  48.00),
(16, 20, 1,  52.00),  (16, 19, 1,  135.00),
(17, 8,  1,  125.00), (17, 16, 1,  125.00),
(18, 7,  5,  155.00);
