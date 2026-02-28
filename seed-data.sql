-- ============================================================
-- Shah & Associates — Seed / Demo Data
-- Run in: Supabase Dashboard → SQL Editor → New Query
--
-- SAFE TO RE-RUN: The DO block will raise an error if clients
-- already exist, so you won't get duplicate data.
--
-- REQUIRES: At least one active profile row in the profiles
-- table (i.e. you must have signed in at least once).
-- ============================================================

DO $$
DECLARE
  p1 uuid;  -- first active user
  p2 uuid;  -- second active user (falls back to p1)

  -- Pre-generate service UUIDs so we can reference them in later inserts
  svc_gst     uuid := gen_random_uuid();
  svc_itr     uuid := gen_random_uuid();
  svc_tds     uuid := gen_random_uuid();
  svc_audit   uuid := gen_random_uuid();
  svc_payroll uuid := gen_random_uuid();
  svc_roc     uuid := gen_random_uuid();
  svc_books   uuid := gen_random_uuid();
  svc_bizreg  uuid := gen_random_uuid();
  svc_taxplan uuid := gen_random_uuid();
  svc_mca     uuid := gen_random_uuid();

  -- Pre-generate client UUIDs
  c1  uuid := gen_random_uuid();
  c2  uuid := gen_random_uuid();
  c3  uuid := gen_random_uuid();
  c4  uuid := gen_random_uuid();
  c5  uuid := gen_random_uuid();
  c6  uuid := gen_random_uuid();
  c7  uuid := gen_random_uuid();
  c8  uuid := gen_random_uuid();
  c9  uuid := gen_random_uuid();
  c10 uuid := gen_random_uuid();
  c11 uuid := gen_random_uuid();
  c12 uuid := gen_random_uuid();
  c13 uuid := gen_random_uuid();
  c14 uuid := gen_random_uuid();
  c15 uuid := gen_random_uuid();
  c16 uuid := gen_random_uuid();
  c17 uuid := gen_random_uuid();
  c18 uuid := gen_random_uuid();
  c19 uuid := gen_random_uuid();
  c20 uuid := gen_random_uuid();

BEGIN

  -- ── Guard: require at least one profile ───────────────────────────────
  SELECT id INTO p1 FROM profiles WHERE is_active = true ORDER BY created_at LIMIT 1;
  IF p1 IS NULL THEN
    RAISE EXCEPTION 'No active profiles found. Sign in to the app first to create your profile row, then re-run this script.';
  END IF;
  SELECT id INTO p2 FROM profiles WHERE is_active = true ORDER BY created_at LIMIT 1 OFFSET 1;
  IF p2 IS NULL THEN p2 := p1; END IF;  -- only one user → both point to the same profile

  -- ── Guard: skip if already seeded ────────────────────────────────────
  IF EXISTS (SELECT 1 FROM clients WHERE client_code = 'SHR001') THEN
    RAISE EXCEPTION 'Seed data already present (SHR001 exists). To re-seed, delete existing data first.';
  END IF;


  -- ══════════════════════════════════════════════════════════════════════
  -- 1. SERVICES  (10 rows)
  -- ══════════════════════════════════════════════════════════════════════
  INSERT INTO services (id, name, description, frequency, default_fee) VALUES
    (svc_gst,     'GST Filing',            'Monthly GST return filing (GSTR-1 & GSTR-3B)',       'monthly',   2500),
    (svc_itr,     'Income Tax Return',     'Annual ITR filing for individuals, firms & companies','yearly',    5000),
    (svc_tds,     'TDS Filing',            'Quarterly TDS return (24Q/26Q) and challan filing',   'monthly',   3000),
    (svc_audit,   'Company Audit',         'Statutory audit as per Companies Act 2013',           'yearly',   15000),
    (svc_payroll, 'Payroll Processing',    'Monthly salary computation, PF/ESI filing',           'monthly',   4000),
    (svc_roc,     'ROC Filing',            'Annual returns and forms filing with MCA/ROC',        'yearly',    8000),
    (svc_books,   'Bookkeeping',           'Monthly bookkeeping and ledger maintenance',          'monthly',   3500),
    (svc_bizreg,  'Business Registration', 'One-time company / LLP / firm registration',         'one_time', 10000),
    (svc_taxplan, 'Tax Planning',          'Annual tax planning, advisory, and structuring',      'yearly',    6000),
    (svc_mca,     'MCA Compliance',        'Monthly MCA secretarial and ROC compliance work',    'monthly',   2000);


  -- ══════════════════════════════════════════════════════════════════════
  -- 2. CLIENTS  (20 rows — 19 active, 1 inactive)
  -- ══════════════════════════════════════════════════════════════════════
  INSERT INTO clients (id, business_name, client_code, contact_person, account_manager_id, is_active) VALUES
    (c1,  'Sharma Enterprises',      'SHR001', 'Raj Sharma',       p1, true),
    (c2,  'Patel & Sons',            'PAT001', 'Kiran Patel',      p2, true),
    (c3,  'Mehta Trading Co',        'MEH001', 'Suresh Mehta',     p1, true),
    (c4,  'Gupta Industries',        'GUP001', 'Ashok Gupta',      p2, true),
    (c5,  'Joshi Consultants',       'JOS001', 'Priya Joshi',      p1, true),
    (c6,  'Desai Exports',           'DES001', 'Nilesh Desai',     p2, true),
    (c7,  'Shah Manufacturing',      'SHA001', 'Ravi Shah',        p1, true),
    (c8,  'Verma Tech Solutions',    'VER001', 'Anil Verma',       p2, true),
    (c9,  'Kumar Real Estate',       'KUM001', 'Deepak Kumar',     p1, true),
    (c10, 'Agarwal Pharma',          'AGA001', 'Sanjay Agarwal',   p2, true),
    (c11, 'Malhotra Foods',          'MAL001', 'Ritu Malhotra',    p1, true),
    (c12, 'Saxena & Co',             'SAX001', 'Vijay Saxena',     p2, true),
    (c13, 'Bose Electronics',        'BOS001', 'Subhas Bose',      p1, true),
    (c14, 'Nair Services',           'NAI001', 'Madhavan Nair',    p2, true),
    (c15, 'Reddy Construction',      'RED001', 'Venkat Reddy',     p1, true),
    (c16, 'Iyer Associates',         'IYE001', 'Krishnan Iyer',    p2, true),
    (c17, 'Chandra Hospitality',     'CHA001', 'Rahul Chandra',    p1, true),
    (c18, 'Pandey Logistics',        'PAN001', 'Mukesh Pandey',    p2, true),
    (c19, 'Kapoor Fashion',          'KAP001', 'Sunita Kapoor',    p1, false),  -- inactive client
    (c20, 'Trivedi Healthcare',      'TRI001', 'Hemant Trivedi',   p2, true);


  -- ══════════════════════════════════════════════════════════════════════
  -- 3. CLIENT_SERVICES  (each client gets 2–5 services)
  -- ══════════════════════════════════════════════════════════════════════
  INSERT INTO client_services (client_id, service_id, custom_fee) VALUES
    -- Sharma Enterprises: GST, ITR, Bookkeeping (custom), Payroll
    (c1,  svc_gst,     NULL),
    (c1,  svc_itr,     NULL),
    (c1,  svc_books,   4000),
    (c1,  svc_payroll, NULL),
    -- Patel & Sons: GST (custom), TDS, ROC, Audit (custom)
    (c2,  svc_gst,     3000),
    (c2,  svc_tds,     NULL),
    (c2,  svc_roc,     NULL),
    (c2,  svc_audit,  18000),
    -- Mehta Trading: GST, Bookkeeping
    (c3,  svc_gst,     NULL),
    (c3,  svc_books,   NULL),
    -- Gupta Industries: GST (custom), TDS (custom), Payroll (custom), Audit, ROC
    (c4,  svc_gst,     3500),
    (c4,  svc_tds,     3500),
    (c4,  svc_payroll, 5000),
    (c4,  svc_audit,   NULL),
    (c4,  svc_roc,     NULL),
    -- Joshi Consultants: ITR (custom), Tax Planning
    (c5,  svc_itr,     7000),
    (c5,  svc_taxplan, NULL),
    -- Desai Exports: GST, TDS, MCA
    (c6,  svc_gst,     NULL),
    (c6,  svc_tds,     NULL),
    (c6,  svc_mca,     NULL),
    -- Shah Manufacturing: GST, Payroll, Bookkeeping, Business Registration
    (c7,  svc_gst,     NULL),
    (c7,  svc_payroll, NULL),
    (c7,  svc_books,   NULL),
    (c7,  svc_bizreg,  NULL),
    -- Verma Tech: GST, ITR, MCA (custom)
    (c8,  svc_gst,     NULL),
    (c8,  svc_itr,     NULL),
    (c8,  svc_mca,     2500),
    -- Kumar Real Estate: ITR, Tax Planning (custom), ROC
    (c9,  svc_itr,     NULL),
    (c9,  svc_taxplan, 8000),
    (c9,  svc_roc,     NULL),
    -- Agarwal Pharma: GST, TDS, Audit, Payroll
    (c10, svc_gst,     NULL),
    (c10, svc_tds,     NULL),
    (c10, svc_audit,   NULL),
    (c10, svc_payroll, NULL),
    -- Malhotra Foods: GST, Bookkeeping, Payroll (custom)
    (c11, svc_gst,     NULL),
    (c11, svc_books,   NULL),
    (c11, svc_payroll, 4500),
    -- Saxena & Co: ITR (custom), Tax Planning
    (c12, svc_itr,     6000),
    (c12, svc_taxplan, NULL),
    -- Bose Electronics: GST, TDS, MCA, Audit (custom)
    (c13, svc_gst,     NULL),
    (c13, svc_tds,     NULL),
    (c13, svc_mca,     NULL),
    (c13, svc_audit,  20000),
    -- Nair Services: GST, Bookkeeping
    (c14, svc_gst,     NULL),
    (c14, svc_books,   NULL),
    -- Reddy Construction: GST, TDS, ITR
    (c15, svc_gst,     NULL),
    (c15, svc_tds,     NULL),
    (c15, svc_itr,     NULL),
    -- Iyer Associates: GST, ITR, ROC
    (c16, svc_gst,     NULL),
    (c16, svc_itr,     NULL),
    (c16, svc_roc,     NULL),
    -- Chandra Hospitality: GST, Payroll, Bookkeeping (custom)
    (c17, svc_gst,     NULL),
    (c17, svc_payroll, NULL),
    (c17, svc_books,   4000),
    -- Pandey Logistics: GST, TDS, MCA
    (c18, svc_gst,     NULL),
    (c18, svc_tds,     NULL),
    (c18, svc_mca,     NULL),
    -- Kapoor Fashion (inactive): GST only
    (c19, svc_gst,     NULL),
    -- Trivedi Healthcare: GST, TDS, Payroll, Audit (custom)
    (c20, svc_gst,     NULL),
    (c20, svc_tds,     NULL),
    (c20, svc_payroll, NULL),
    (c20, svc_audit,  12000);


  -- ══════════════════════════════════════════════════════════════════════
  -- 4. TIME ENTRIES  (~40 entries across the last 6 months)
  -- ══════════════════════════════════════════════════════════════════════
  INSERT INTO time_entries (client_id, service_id, user_id, date, minutes, notes) VALUES
    -- February 2026
    (c1,  svc_gst,     p1, '2026-02-20', 90,  'GSTR-1 preparation and filing'),
    (c2,  svc_tds,     p2, '2026-02-18', 120, 'TDS Q3 return filing'),
    (c3,  svc_books,   p1, '2026-02-15', 60,  'Monthly bookkeeping reconciliation'),
    (c4,  svc_payroll, p2, '2026-02-10', 90,  'February payroll processing'),
    (c5,  svc_taxplan, p1, '2026-02-08', 180, 'Tax planning advisory meeting'),
    (c10, svc_gst,     p2, '2026-02-05', 75,  'GSTR-3B computation and filing'),
    (c13, svc_tds,     p1, '2026-02-03', 120, 'TDS return preparation'),
    (c20, svc_gst,     p2, '2026-02-22', 90,  'GST filing February'),
    -- January 2026
    (c1,  svc_books,   p1, '2026-01-28', 60,  'January bookkeeping'),
    (c2,  svc_gst,     p2, '2026-01-25', 90,  'GST reconciliation January'),
    (c7,  svc_payroll, p1, '2026-01-20', 90,  'January payroll processing'),
    (c8,  svc_mca,     p2, '2026-01-18', 45,  'MCA monthly compliance check'),
    (c11, svc_gst,     p1, '2026-01-15', 75,  'GSTR-1 filing January'),
    (c15, svc_itr,     p2, '2026-01-12', 240, 'ITR draft preparation'),
    (c20, svc_audit,   p1, '2026-01-10', 300, 'Audit fieldwork - balance sheet review'),
    (c4,  svc_gst,     p2, '2026-01-08', 90,  'GST filing January'),
    (c17, svc_books,   p1, '2026-01-22', 60,  'January bookkeeping Chandra'),
    -- December 2025
    (c3,  svc_gst,     p1, '2025-12-28', 75,  'December GST filing'),
    (c6,  svc_tds,     p2, '2025-12-22', 120, 'TDS Q3 advance computation'),
    (c9,  svc_taxplan, p1, '2025-12-20', 120, 'Year-end tax planning session'),
    (c12, svc_itr,     p2, '2025-12-18', 180, 'ITR revision - updated figures'),
    (c2,  svc_audit,   p1, '2025-12-15', 480, 'Annual audit fieldwork - Day 1'),
    (c2,  svc_audit,   p1, '2025-12-16', 420, 'Annual audit fieldwork - Day 2'),
    (c14, svc_books,   p2, '2025-12-10', 60,  'December bookkeeping'),
    (c18, svc_mca,     p1, '2025-12-05', 45,  'MCA filing December'),
    (c13, svc_gst,     p2, '2025-12-20', 90,  'December GST Bose Electronics'),
    -- November 2025
    (c1,  svc_gst,     p1, '2025-11-25', 90,  'November GST filing'),
    (c10, svc_tds,     p2, '2025-11-22', 120, 'TDS filing November'),
    (c7,  svc_books,   p1, '2025-11-18', 75,  'November bookkeeping'),
    (c4,  svc_payroll, p2, '2025-11-10', 90,  'November payroll'),
    (c5,  svc_itr,     p1, '2025-11-12', 120, 'ITR follow-up filing'),
    (c11, svc_payroll, p2, '2025-11-08', 90,  'November payroll Malhotra'),
    -- October 2025
    (c1,  svc_payroll, p1, '2025-10-28', 90,  'October payroll processing'),
    (c16, svc_roc,     p1, '2025-10-20', 180, 'ROC annual return filing'),
    (c9,  svc_roc,     p2, '2025-10-18', 150, 'ROC filing Kumar Real Estate'),
    (c20, svc_tds,     p1, '2025-10-15', 120, 'October TDS return'),
    -- September 2025
    (c2,  svc_gst,     p1, '2025-09-28', 90,  'September GST filing'),
    (c7,  svc_bizreg,  p1, '2025-09-18', 240, 'Business registration documentation'),
    (c8,  svc_itr,     p2, '2025-09-15', 180, 'ITR filing Verma Tech'),
    (c15, svc_tds,     p1, '2025-09-10', 120, 'September TDS return');


  -- ══════════════════════════════════════════════════════════════════════
  -- 5. FEE RECORDS
  --    Monthly services: period_month = 1..12
  --    Yearly / one_time services: period_month = NULL
  -- ══════════════════════════════════════════════════════════════════════

  -- ── GST Filing (monthly) ─────────────────────────────────────────────
  INSERT INTO fee_records (client_id, service_id, period_year, period_month, amount, is_paid, paid_date) VALUES
    -- Sharma (c1) — all paid except current month
    (c1, svc_gst, 2025, 9,  2500, true,  '2025-10-05'),
    (c1, svc_gst, 2025, 10, 2500, true,  '2025-11-03'),
    (c1, svc_gst, 2025, 11, 2500, true,  '2025-12-04'),
    (c1, svc_gst, 2025, 12, 2500, true,  '2026-01-06'),
    (c1, svc_gst, 2026, 1,  2500, true,  '2026-02-04'),
    (c1, svc_gst, 2026, 2,  2500, false, NULL),
    -- Patel (c2) — 3 months outstanding
    (c2, svc_gst, 2025, 9,  3000, true,  '2025-10-10'),
    (c2, svc_gst, 2025, 10, 3000, true,  '2025-11-08'),
    (c2, svc_gst, 2025, 11, 3000, true,  '2025-12-06'),
    (c2, svc_gst, 2025, 12, 3000, false, NULL),
    (c2, svc_gst, 2026, 1,  3000, false, NULL),
    (c2, svc_gst, 2026, 2,  3000, false, NULL),
    -- Mehta (c3) — mostly paid
    (c3, svc_gst, 2025, 10, 2500, true,  '2025-11-05'),
    (c3, svc_gst, 2025, 11, 2500, true,  '2025-12-05'),
    (c3, svc_gst, 2025, 12, 2500, true,  '2026-01-07'),
    (c3, svc_gst, 2026, 1,  2500, true,  '2026-02-05'),
    (c3, svc_gst, 2026, 2,  2500, false, NULL),
    -- Gupta (c4)
    (c4, svc_gst, 2025, 9,  3500, true,  '2025-10-08'),
    (c4, svc_gst, 2025, 10, 3500, true,  '2025-11-10'),
    (c4, svc_gst, 2025, 11, 3500, true,  '2025-12-08'),
    (c4, svc_gst, 2025, 12, 3500, true,  '2026-01-09'),
    (c4, svc_gst, 2026, 1,  3500, false, NULL),
    (c4, svc_gst, 2026, 2,  3500, false, NULL),
    -- Desai (c6)
    (c6, svc_gst, 2025, 11, 2500, true,  '2025-12-12'),
    (c6, svc_gst, 2025, 12, 2500, true,  '2026-01-14'),
    (c6, svc_gst, 2026, 1,  2500, false, NULL),
    (c6, svc_gst, 2026, 2,  2500, false, NULL),
    -- Shah Manufacturing (c7)
    (c7, svc_gst, 2025, 10, 2500, true,  '2025-11-06'),
    (c7, svc_gst, 2025, 11, 2500, true,  '2025-12-07'),
    (c7, svc_gst, 2025, 12, 2500, true,  '2026-01-08'),
    (c7, svc_gst, 2026, 1,  2500, true,  '2026-02-06'),
    (c7, svc_gst, 2026, 2,  2500, false, NULL),
    -- Verma Tech (c8)
    (c8, svc_gst, 2025, 11, 2500, true,  '2025-12-10'),
    (c8, svc_gst, 2025, 12, 2500, false, NULL),
    (c8, svc_gst, 2026, 1,  2500, false, NULL),
    -- Agarwal (c10)
    (c10, svc_gst, 2025, 10, 2500, true,  '2025-11-12'),
    (c10, svc_gst, 2025, 11, 2500, true,  '2025-12-10'),
    (c10, svc_gst, 2025, 12, 2500, false, NULL),
    (c10, svc_gst, 2026, 1,  2500, false, NULL),
    (c10, svc_gst, 2026, 2,  2500, false, NULL),
    -- Malhotra (c11)
    (c11, svc_gst, 2025, 11, 2500, true,  '2025-12-12'),
    (c11, svc_gst, 2025, 12, 2500, true,  '2026-01-10'),
    (c11, svc_gst, 2026, 1,  2500, false, NULL),
    (c11, svc_gst, 2026, 2,  2500, false, NULL),
    -- Bose Electronics (c13)
    (c13, svc_gst, 2025, 10, 2500, true,  '2025-11-15'),
    (c13, svc_gst, 2025, 11, 2500, true,  '2025-12-15'),
    (c13, svc_gst, 2025, 12, 2500, true,  '2026-01-14'),
    (c13, svc_gst, 2026, 1,  2500, true,  '2026-02-12'),
    (c13, svc_gst, 2026, 2,  2500, false, NULL),
    -- Nair (c14)
    (c14, svc_gst, 2025, 12, 2500, true,  '2026-01-16'),
    (c14, svc_gst, 2026, 1,  2500, false, NULL),
    -- Reddy (c15)
    (c15, svc_gst, 2025, 11, 2500, true,  '2025-12-14'),
    (c15, svc_gst, 2025, 12, 2500, true,  '2026-01-13'),
    (c15, svc_gst, 2026, 1,  2500, false, NULL),
    -- Iyer (c16)
    (c16, svc_gst, 2025, 12, 2500, true,  '2026-01-18'),
    (c16, svc_gst, 2026, 1,  2500, false, NULL),
    -- Chandra (c17)
    (c17, svc_gst, 2025, 11, 2500, true,  '2025-12-16'),
    (c17, svc_gst, 2025, 12, 2500, true,  '2026-01-15'),
    (c17, svc_gst, 2026, 1,  2500, true,  '2026-02-14'),
    (c17, svc_gst, 2026, 2,  2500, false, NULL),
    -- Pandey (c18)
    (c18, svc_gst, 2025, 12, 2500, false, NULL),
    (c18, svc_gst, 2026, 1,  2500, false, NULL),
    -- Trivedi (c20)
    (c20, svc_gst, 2025, 11, 2500, true,  '2025-12-18'),
    (c20, svc_gst, 2025, 12, 2500, true,  '2026-01-17'),
    (c20, svc_gst, 2026, 1,  2500, false, NULL),
    (c20, svc_gst, 2026, 2,  2500, false, NULL);

  -- ── TDS Filing (monthly) ─────────────────────────────────────────────
  INSERT INTO fee_records (client_id, service_id, period_year, period_month, amount, is_paid, paid_date) VALUES
    (c2,  svc_tds, 2025, 10, 3000, true,  '2025-11-10'),
    (c2,  svc_tds, 2025, 11, 3000, true,  '2025-12-10'),
    (c2,  svc_tds, 2025, 12, 3000, false, NULL),
    (c2,  svc_tds, 2026, 1,  3000, false, NULL),
    (c4,  svc_tds, 2025, 10, 3500, true,  '2025-11-12'),
    (c4,  svc_tds, 2025, 11, 3500, true,  '2025-12-12'),
    (c4,  svc_tds, 2025, 12, 3500, true,  '2026-01-12'),
    (c4,  svc_tds, 2026, 1,  3500, false, NULL),
    (c4,  svc_tds, 2026, 2,  3500, false, NULL),
    (c6,  svc_tds, 2025, 11, 3000, true,  '2025-12-14'),
    (c6,  svc_tds, 2025, 12, 3000, false, NULL),
    (c6,  svc_tds, 2026, 1,  3000, false, NULL),
    (c10, svc_tds, 2025, 11, 3000, true,  '2025-12-14'),
    (c10, svc_tds, 2025, 12, 3000, false, NULL),
    (c10, svc_tds, 2026, 1,  3000, false, NULL),
    (c13, svc_tds, 2025, 11, 3000, true,  '2025-12-16'),
    (c13, svc_tds, 2025, 12, 3000, true,  '2026-01-15'),
    (c13, svc_tds, 2026, 1,  3000, false, NULL),
    (c15, svc_tds, 2025, 11, 3000, true,  '2025-12-18'),
    (c15, svc_tds, 2025, 12, 3000, false, NULL),
    (c18, svc_tds, 2025, 12, 3000, false, NULL),
    (c18, svc_tds, 2026, 1,  3000, false, NULL),
    (c20, svc_tds, 2025, 11, 3000, true,  '2025-12-18'),
    (c20, svc_tds, 2025, 12, 3000, false, NULL),
    (c20, svc_tds, 2026, 1,  3000, false, NULL);

  -- ── Payroll Processing (monthly) ─────────────────────────────────────
  INSERT INTO fee_records (client_id, service_id, period_year, period_month, amount, is_paid, paid_date) VALUES
    (c1,  svc_payroll, 2025, 9,  4000, true,  '2025-10-02'),
    (c1,  svc_payroll, 2025, 10, 4000, true,  '2025-11-02'),
    (c1,  svc_payroll, 2025, 11, 4000, true,  '2025-12-02'),
    (c1,  svc_payroll, 2025, 12, 4000, true,  '2026-01-02'),
    (c1,  svc_payroll, 2026, 1,  4000, true,  '2026-02-02'),
    (c1,  svc_payroll, 2026, 2,  4000, false, NULL),
    (c4,  svc_payroll, 2025, 10, 5000, true,  '2025-11-03'),
    (c4,  svc_payroll, 2025, 11, 5000, true,  '2025-12-03'),
    (c4,  svc_payroll, 2025, 12, 5000, true,  '2026-01-03'),
    (c4,  svc_payroll, 2026, 1,  5000, false, NULL),
    (c7,  svc_payroll, 2025, 11, 4000, true,  '2025-12-05'),
    (c7,  svc_payroll, 2025, 12, 4000, true,  '2026-01-05'),
    (c7,  svc_payroll, 2026, 1,  4000, false, NULL),
    (c10, svc_payroll, 2025, 11, 4000, true,  '2025-12-06'),
    (c10, svc_payroll, 2025, 12, 4000, false, NULL),
    (c11, svc_payroll, 2025, 11, 4500, true,  '2025-12-08'),
    (c11, svc_payroll, 2025, 12, 4500, false, NULL),
    (c17, svc_payroll, 2025, 12, 4000, false, NULL),
    (c20, svc_payroll, 2025, 12, 4000, false, NULL),
    (c20, svc_payroll, 2026, 1,  4000, false, NULL);

  -- ── Bookkeeping (monthly) ─────────────────────────────────────────────
  INSERT INTO fee_records (client_id, service_id, period_year, period_month, amount, is_paid, paid_date) VALUES
    (c1,  svc_books, 2025, 10, 4000, true, '2025-11-05'),
    (c1,  svc_books, 2025, 11, 4000, true, '2025-12-05'),
    (c1,  svc_books, 2025, 12, 4000, true, '2026-01-06'),
    (c1,  svc_books, 2026, 1,  4000, true, '2026-02-04'),
    (c1,  svc_books, 2026, 2,  4000, false, NULL),
    (c3,  svc_books, 2025, 11, 3500, true, '2025-12-08'),
    (c3,  svc_books, 2025, 12, 3500, true, '2026-01-09'),
    (c3,  svc_books, 2026, 1,  3500, false, NULL),
    (c7,  svc_books, 2025, 11, 3500, true, '2025-12-08'),
    (c7,  svc_books, 2025, 12, 3500, true, '2026-01-08'),
    (c7,  svc_books, 2026, 1,  3500, false, NULL),
    (c11, svc_books, 2025, 11, 3500, true, '2025-12-10'),
    (c11, svc_books, 2025, 12, 3500, true, '2026-01-10'),
    (c11, svc_books, 2026, 1,  3500, false, NULL),
    (c14, svc_books, 2025, 12, 3500, true, '2026-01-20'),
    (c14, svc_books, 2026, 1,  3500, false, NULL),
    (c17, svc_books, 2025, 12, 4000, false, NULL),
    (c17, svc_books, 2026, 1,  4000, false, NULL);

  -- ── MCA Compliance (monthly) ──────────────────────────────────────────
  INSERT INTO fee_records (client_id, service_id, period_year, period_month, amount, is_paid, paid_date) VALUES
    (c6,  svc_mca, 2025, 12, 2000, true, '2026-01-15'),
    (c6,  svc_mca, 2026, 1,  2000, false, NULL),
    (c8,  svc_mca, 2025, 12, 2500, true, '2026-01-18'),
    (c8,  svc_mca, 2026, 1,  2500, false, NULL),
    (c13, svc_mca, 2025, 12, 2000, false, NULL),
    (c18, svc_mca, 2025, 12, 2000, false, NULL),
    (c18, svc_mca, 2026, 1,  2000, false, NULL);

  -- ── Yearly & One-Time services (period_month = NULL) ──────────────────
  INSERT INTO fee_records (client_id, service_id, period_year, period_month, amount, is_paid, paid_date) VALUES
    -- Income Tax Return (yearly) - 2025
    (c2,  svc_itr, 2025, NULL, NULL,  false, NULL),
    (c5,  svc_itr, 2025, NULL, 7000,  true,  '2025-09-20'),
    (c8,  svc_itr, 2025, NULL, 5000,  true,  '2025-10-15'),
    (c9,  svc_itr, 2025, NULL, 5000,  true,  '2025-10-22'),
    (c12, svc_itr, 2025, NULL, 6000,  true,  '2025-11-05'),
    (c15, svc_itr, 2025, NULL, 5000,  false, NULL),
    (c16, svc_itr, 2025, NULL, 5000,  false, NULL),
    -- ITR - 2024 (historical)
    (c5,  svc_itr, 2024, NULL, 7000,  true,  '2024-09-18'),
    (c8,  svc_itr, 2024, NULL, 5000,  true,  '2024-10-10'),
    (c12, svc_itr, 2024, NULL, 6000,  true,  '2024-11-02'),
    -- Company Audit (yearly) - 2025
    (c2,  svc_audit, 2025, NULL, 18000, true,  '2025-12-30'),
    (c4,  svc_audit, 2025, NULL, 15000, true,  '2025-11-25'),
    (c10, svc_audit, 2025, NULL, 15000, false, NULL),
    (c13, svc_audit, 2025, NULL, 20000, false, NULL),
    (c20, svc_audit, 2025, NULL, 12000, false, NULL),
    -- ROC Filing (yearly) - 2025
    (c2,  svc_roc, 2025, NULL, 8000,  true,  '2025-10-20'),
    (c4,  svc_roc, 2025, NULL, 8000,  true,  '2025-11-15'),
    (c9,  svc_roc, 2025, NULL, 8000,  true,  '2025-10-25'),
    (c16, svc_roc, 2025, NULL, 8000,  false, NULL),
    -- Tax Planning (yearly) - 2025
    (c5,  svc_taxplan, 2025, NULL, 6000, true,  '2025-04-15'),
    (c9,  svc_taxplan, 2025, NULL, 8000, true,  '2025-04-20'),
    (c12, svc_taxplan, 2025, NULL, 6000, true,  '2025-04-25'),
    -- Business Registration (one_time) - 2025
    (c7,  svc_bizreg, 2025, NULL, 10000, true, '2025-09-25');


  -- ══════════════════════════════════════════════════════════════════════
  -- 6. TASK RECORDS
  --    Same period_month convention as fee_records.
  --    completed_by / completed_at = NULL when is_done = false.
  -- ══════════════════════════════════════════════════════════════════════

  -- ── GST tasks (monthly) ───────────────────────────────────────────────
  INSERT INTO task_records (client_id, service_id, period_year, period_month, is_done, completed_by, completed_at) VALUES
    -- December 2025 — all done
    (c1,  svc_gst, 2025, 12, true, p1, '2025-12-28 10:00:00'),
    (c2,  svc_gst, 2025, 12, true, p2, '2025-12-26 11:00:00'),
    (c3,  svc_gst, 2025, 12, true, p1, '2025-12-27 09:30:00'),
    (c4,  svc_gst, 2025, 12, true, p2, '2025-12-25 14:00:00'),
    (c6,  svc_gst, 2025, 12, true, p2, '2025-12-28 15:00:00'),
    (c7,  svc_gst, 2025, 12, true, p1, '2025-12-26 10:00:00'),
    (c10, svc_gst, 2025, 12, true, p1, '2025-12-29 09:00:00'),
    (c11, svc_gst, 2025, 12, true, p2, '2025-12-28 11:00:00'),
    (c13, svc_gst, 2025, 12, true, p1, '2025-12-27 16:00:00'),
    (c14, svc_gst, 2025, 12, true, p2, '2025-12-30 10:00:00'),
    (c17, svc_gst, 2025, 12, true, p2, '2025-12-28 13:00:00'),
    (c20, svc_gst, 2025, 12, true, p1, '2025-12-27 15:00:00'),
    -- January 2026 — mostly done
    (c1,  svc_gst, 2026, 1, true, p1, '2026-01-25 10:00:00'),
    (c2,  svc_gst, 2026, 1, true, p2, '2026-01-24 11:00:00'),
    (c3,  svc_gst, 2026, 1, true, p1, '2026-01-25 14:00:00'),
    (c4,  svc_gst, 2026, 1, false, NULL, NULL),
    (c6,  svc_gst, 2026, 1, true, p2, '2026-01-26 10:00:00'),
    (c7,  svc_gst, 2026, 1, true, p1, '2026-01-24 15:00:00'),
    (c10, svc_gst, 2026, 1, true, p1, '2026-01-26 09:00:00'),
    (c11, svc_gst, 2026, 1, false, NULL, NULL),
    (c13, svc_gst, 2026, 1, true, p1, '2026-01-24 16:00:00'),
    (c17, svc_gst, 2026, 1, true, p2, '2026-01-25 13:00:00'),
    -- February 2026 — current month, mostly pending
    (c1,  svc_gst, 2026, 2, true,  p1, '2026-02-20 10:00:00'),
    (c2,  svc_gst, 2026, 2, false, NULL, NULL),
    (c3,  svc_gst, 2026, 2, false, NULL, NULL),
    (c4,  svc_gst, 2026, 2, false, NULL, NULL),
    (c7,  svc_gst, 2026, 2, false, NULL, NULL),
    (c10, svc_gst, 2026, 2, false, NULL, NULL),
    (c13, svc_gst, 2026, 2, false, NULL, NULL),
    (c17, svc_gst, 2026, 2, false, NULL, NULL),
    (c20, svc_gst, 2026, 2, false, NULL, NULL);

  -- ── TDS tasks (monthly) ───────────────────────────────────────────────
  INSERT INTO task_records (client_id, service_id, period_year, period_month, is_done, completed_by, completed_at) VALUES
    (c2,  svc_tds, 2025, 12, true, p2, '2025-12-22 10:00:00'),
    (c4,  svc_tds, 2025, 12, true, p2, '2025-12-20 11:00:00'),
    (c6,  svc_tds, 2025, 12, true, p1, '2025-12-23 14:00:00'),
    (c10, svc_tds, 2025, 12, true, p1, '2025-12-23 09:00:00'),
    (c13, svc_tds, 2025, 12, true, p2, '2025-12-21 10:00:00'),
    (c15, svc_tds, 2025, 12, true, p1, '2025-12-24 11:00:00'),
    (c20, svc_tds, 2025, 12, true, p2, '2025-12-21 15:00:00'),
    (c2,  svc_tds, 2026, 1, true, p2, '2026-01-22 10:00:00'),
    (c4,  svc_tds, 2026, 1, false, NULL, NULL),
    (c10, svc_tds, 2026, 1, true, p1, '2026-01-23 11:00:00'),
    (c13, svc_tds, 2026, 1, true, p2, '2026-01-22 14:00:00'),
    (c20, svc_tds, 2026, 1, false, NULL, NULL),
    (c2,  svc_tds, 2026, 2, false, NULL, NULL),
    (c4,  svc_tds, 2026, 2, false, NULL, NULL),
    (c10, svc_tds, 2026, 2, false, NULL, NULL);

  -- ── Payroll tasks (monthly) ───────────────────────────────────────────
  INSERT INTO task_records (client_id, service_id, period_year, period_month, is_done, completed_by, completed_at) VALUES
    (c1,  svc_payroll, 2025, 12, true, p1, '2025-12-30 09:00:00'),
    (c4,  svc_payroll, 2025, 12, true, p2, '2025-12-29 10:00:00'),
    (c7,  svc_payroll, 2025, 12, true, p1, '2025-12-30 11:00:00'),
    (c10, svc_payroll, 2025, 12, true, p2, '2025-12-31 09:00:00'),
    (c11, svc_payroll, 2025, 12, true, p1, '2025-12-30 14:00:00'),
    (c1,  svc_payroll, 2026, 1, true, p1, '2026-01-28 09:00:00'),
    (c4,  svc_payroll, 2026, 1, false, NULL, NULL),
    (c7,  svc_payroll, 2026, 1, false, NULL, NULL),
    (c10, svc_payroll, 2026, 1, false, NULL, NULL),
    (c1,  svc_payroll, 2026, 2, false, NULL, NULL);

  -- ── Bookkeeping tasks (monthly) ───────────────────────────────────────
  INSERT INTO task_records (client_id, service_id, period_year, period_month, is_done, completed_by, completed_at) VALUES
    (c1,  svc_books, 2025, 12, true, p1, '2026-01-05 10:00:00'),
    (c3,  svc_books, 2025, 12, true, p1, '2026-01-06 11:00:00'),
    (c7,  svc_books, 2025, 12, true, p1, '2026-01-06 14:00:00'),
    (c11, svc_books, 2025, 12, true, p2, '2026-01-07 09:00:00'),
    (c14, svc_books, 2025, 12, true, p2, '2026-01-08 10:00:00'),
    (c1,  svc_books, 2026, 1, true, p1, '2026-02-04 10:00:00'),
    (c3,  svc_books, 2026, 1, false, NULL, NULL),
    (c7,  svc_books, 2026, 1, false, NULL, NULL),
    (c11, svc_books, 2026, 1, false, NULL, NULL),
    (c14, svc_books, 2026, 1, false, NULL, NULL),
    (c1,  svc_books, 2026, 2, false, NULL, NULL);

  -- ── Yearly tasks (period_month = NULL) ────────────────────────────────
  INSERT INTO task_records (client_id, service_id, period_year, period_month, is_done, completed_by, completed_at) VALUES
    -- ITR 2025
    (c5,  svc_itr, 2025, NULL, true,  p1, '2025-09-18 10:00:00'),
    (c8,  svc_itr, 2025, NULL, true,  p2, '2025-10-12 11:00:00'),
    (c9,  svc_itr, 2025, NULL, true,  p1, '2025-10-20 14:00:00'),
    (c12, svc_itr, 2025, NULL, true,  p2, '2025-11-02 09:00:00'),
    (c15, svc_itr, 2025, NULL, false, NULL, NULL),
    (c16, svc_itr, 2025, NULL, false, NULL, NULL),
    -- Audit 2025
    (c2,  svc_audit, 2025, NULL, true,  p1, '2025-12-28 17:00:00'),
    (c4,  svc_audit, 2025, NULL, true,  p2, '2025-11-22 16:00:00'),
    (c10, svc_audit, 2025, NULL, false, NULL, NULL),
    (c13, svc_audit, 2025, NULL, false, NULL, NULL),
    (c20, svc_audit, 2025, NULL, false, NULL, NULL),
    -- ROC 2025
    (c2,  svc_roc, 2025, NULL, true,  p2, '2025-10-18 10:00:00'),
    (c4,  svc_roc, 2025, NULL, true,  p1, '2025-11-12 11:00:00'),
    (c9,  svc_roc, 2025, NULL, true,  p1, '2025-10-22 14:00:00'),
    (c16, svc_roc, 2025, NULL, false, NULL, NULL),
    -- Tax Planning 2025
    (c5,  svc_taxplan, 2025, NULL, true, p1, '2025-04-12 10:00:00'),
    (c9,  svc_taxplan, 2025, NULL, true, p1, '2025-04-18 11:00:00'),
    (c12, svc_taxplan, 2025, NULL, true, p2, '2025-04-22 14:00:00'),
    -- Business Registration (one-time) 2025
    (c7,  svc_bizreg, 2025, NULL, true, p1, '2025-09-22 15:00:00');

  RAISE NOTICE '✓ Seed data inserted successfully!';
  RAISE NOTICE '  Services: 10 | Clients: 20 | Client-Services: ~55 | Time entries: 40';
  RAISE NOTICE '  Fee records: ~110 | Task records: ~70';

END $$;
