-- Migration: 002_sample_data.sql
-- Realistic Sample Dataset: 32 Employees, 4 Pods, 4 Processes, 15 Brands (~80% single-resource, ~20% multi-resource)

DO $$
DECLARE
    -- Pod IDs
    p_alpha UUID := 'a0000000-0000-0000-0000-000000000001';
    p_beta  UUID := 'a0000000-0000-0000-0000-000000000002';
    p_gamma UUID := 'a0000000-0000-0000-0000-000000000003';
    p_delta UUID := 'a0000000-0000-0000-0000-000000000004';

    -- Process IDs
    pr_cs  UUID := 'b0000000-0000-0000-0000-000000000001';
    pr_acc UUID := 'b0000000-0000-0000-0000-000000000002';
    pr_ndr UUID := 'b0000000-0000-0000-0000-000000000003';
    pr_ret UUID := 'b0000000-0000-0000-0000-000000000004';

    -- Employee IDs (32 employees)
    -- Pod Alpha (8)
    e_aarav UUID := 'c0000000-0000-0000-0000-000000000001'; -- Lead
    e_sneha UUID := 'c0000000-0000-0000-0000-000000000002';
    e_kabir UUID := 'c0000000-0000-0000-0000-000000000003';
    e_pooja UUID := 'c0000000-0000-0000-0000-000000000004';
    e_siddh UUID := 'c0000000-0000-0000-0000-000000000005';
    e_meera UUID := 'c0000000-0000-0000-0000-000000000006';
    e_adity UUID := 'c0000000-0000-0000-0000-000000000007';
    e_vikra UUID := 'c0000000-0000-0000-0000-000000000008'; -- Floater/Backup

    -- Pod Beta (8)
    e_priya UUID := 'c0000000-0000-0000-0000-000000000009'; -- Lead
    e_neha  UUID := 'c0000000-0000-0000-0000-000000000010';
    e_arjun UUID := 'c0000000-0000-0000-0000-000000000011';
    e_divya UUID := 'c0000000-0000-0000-0000-000000000012';
    e_rahul UUID := 'c0000000-0000-0000-0000-000000000013';
    e_kunal UUID := 'c0000000-0000-0000-0000-000000000014';
    e_tanvi UUID := 'c0000000-0000-0000-0000-000000000015';
    e_varun UUID := 'c0000000-0000-0000-0000-000000000016'; -- Floater/Backup

    -- Pod Gamma (8)
    e_rohan UUID := 'c0000000-0000-0000-0000-000000000017'; -- Lead
    e_kavit UUID := 'c0000000-0000-0000-0000-000000000018';
    e_amitt UUID := 'c0000000-0000-0000-0000-000000000019';
    e_shrey UUID := 'c0000000-0000-0000-0000-000000000020';
    e_ritus UUID := 'c0000000-0000-0000-0000-000000000021';
    e_harsh UUID := 'c0000000-0000-0000-0000-000000000022';
    e_swati UUID := 'c0000000-0000-0000-0000-000000000023';
    e_nikhi UUID := 'c0000000-0000-0000-0000-000000000024'; -- Floater/Backup

    -- Pod Delta (8)
    e_anany UUID := 'c0000000-0000-0000-0000-000000000025'; -- Lead
    e_karan UUID := 'c0000000-0000-0000-0000-000000000026';
    e_ishaa UUID := 'c0000000-0000-0000-0000-000000000027';
    e_simra UUID := 'c0000000-0000-0000-0000-000000000028';
    e_gaura UUID := 'c0000000-0000-0000-0000-000000000029';
    e_preet UUID := 'c0000000-0000-0000-0000-000000000030';
    e_tusha UUID := 'c0000000-0000-0000-0000-000000000031';
    e_mansi UUID := 'c0000000-0000-0000-0000-000000000032'; -- Floater/Backup

    -- Brand IDs (15 Brands)
    b_aura   UUID := 'd0000000-0000-0000-0000-000000000001';
    b_keto   UUID := 'd0000000-0000-0000-0000-000000000002';
    b_velvet UUID := 'd0000000-0000-0000-0000-000000000003';
    b_urban  UUID := 'd0000000-0000-0000-0000-000000000004';
    b_pure   UUID := 'd0000000-0000-0000-0000-000000000005';
    b_nutri  UUID := 'd0000000-0000-0000-0000-000000000006';
    b_chrono UUID := 'd0000000-0000-0000-0000-000000000007';
    b_flex   UUID := 'd0000000-0000-0000-0000-000000000008';
    b_bloom  UUID := 'd0000000-0000-0000-0000-000000000009';
    b_spark  UUID := 'd0000000-0000-0000-0000-000000000010';
    b_cozy   UUID := 'd0000000-0000-0000-0000-000000000011';
    b_aqua   UUID := 'd0000000-0000-0000-0000-000000000012';
    b_zenith UUID := 'd0000000-0000-0000-0000-000000000013'; -- Multi-Resource (3)
    b_pulse  UUID := 'd0000000-0000-0000-0000-000000000014'; -- Multi-Resource (2 sharing CS)
    b_nova   UUID := 'd0000000-0000-0000-0000-000000000015'; -- Multi-Resource (3)

    -- Brand Process IDs
    bp_aura_cs   UUID := 'e0000000-0000-0000-0000-000000000001';
    bp_aura_acc  UUID := 'e0000000-0000-0000-0000-000000000002';
    bp_keto_cs   UUID := 'e0000000-0000-0000-0000-000000000003';
    bp_velvet_cs UUID := 'e0000000-0000-0000-0000-000000000004';
    bp_urban_cs  UUID := 'e0000000-0000-0000-0000-000000000005';
    bp_pure_cs   UUID := 'e0000000-0000-0000-0000-000000000006';
    bp_nutri_ndr UUID := 'e0000000-0000-0000-0000-000000000007';
    bp_chrono_cs UUID := 'e0000000-0000-0000-0000-000000000008';
    bp_flex_cs   UUID := 'e0000000-0000-0000-0000-000000000009';
    bp_bloom_cs  UUID := 'e0000000-0000-0000-0000-000000000010';
    bp_spark_cs  UUID := 'e0000000-0000-0000-0000-000000000011';
    bp_cozy_ndr  UUID := 'e0000000-0000-0000-0000-000000000012';
    bp_aqua_cs   UUID := 'e0000000-0000-0000-0000-000000000013';
    
    -- Zenith Gear (Multi-Resource: CS, ACC, NDR)
    bp_zen_cs    UUID := 'e0000000-0000-0000-0000-000000000014';
    bp_zen_acc   UUID := 'e0000000-0000-0000-0000-000000000015';
    bp_zen_ndr   UUID := 'e0000000-0000-0000-0000-000000000016';

    -- Pulse 24/7 (Multi-Resource: CS shared 24/7)
    bp_pulse_cs  UUID := 'e0000000-0000-0000-0000-000000000017';

    -- Nova Gadgets (Multi-Resource: CS, NDR, ACC)
    bp_nova_cs   UUID := 'e0000000-0000-0000-0000-000000000018';
    bp_nova_ndr  UUID := 'e0000000-0000-0000-0000-000000000019';
    bp_nova_acc  UUID := 'e0000000-0000-0000-0000-000000000020';

BEGIN
    -- Clear existing data if re-seeding
    DELETE FROM roster_conflicts;
    DELETE FROM roster_assignments;
    DELETE FROM rosters;
    DELETE FROM employee_availability;
    DELETE FROM employee_assignments;
    DELETE FROM operating_calendars;
    DELETE FROM brand_processes;
    DELETE FROM processes;
    DELETE FROM brands;
    UPDATE pods SET lead_employee_id = NULL;
    DELETE FROM employees;
    DELETE FROM pods;

    -- 1. Insert Pods
    INSERT INTO pods (id, name, description) VALUES
    (p_alpha, 'Pod Alpha (Beauty & Lifestyle)', 'Specialized in premium direct-to-consumer skincare, personal care, and fashion brands.'),
    (p_beta,  'Pod Beta (Consumer Electronics & Tech)', 'Specialized in gadgets, tech accessories, and high-SLA client accounts.'),
    (p_gamma, 'Pod Gamma (Health, Nutrition & Wellness)', 'Specialized in dietary supplements, healthy food brands, and fitness gear.'),
    (p_delta, 'Pod Delta (Home & Specialty Retail)', 'Specialized in home improvement, artisanal goods, luxury watches, and dental tech.');

    -- 2. Insert Employees (32 Employees)
    -- Pod Alpha
    INSERT INTO employees (id, employee_code, full_name, email, pod_id, role, weekly_off_quota, default_weekly_off_day, max_consecutive_days) VALUES
    (e_aarav, 'EMP-101', 'Aarav Sharma',   'aarav.sharma@datastraw.com',   p_alpha, 'LEAD',             2, 'Sunday', 6),
    (e_sneha, 'EMP-102', 'Sneha Rao',      'sneha.rao@datastraw.com',      p_alpha, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_kabir, 'EMP-103', 'Kabir Mehta',    'kabir.mehta@datastraw.com',    p_alpha, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_pooja, 'EMP-104', 'Pooja Joshi',    'pooja.joshi@datastraw.com',    p_alpha, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_siddh, 'EMP-105', 'Siddharth Das',  'siddharth.das@datastraw.com',  p_alpha, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_meera, 'EMP-106', 'Meera Sen',      'meera.sen@datastraw.com',      p_alpha, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_adity, 'EMP-107', 'Aditya Roy',     'aditya.roy@datastraw.com',     p_alpha, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_vikra, 'EMP-108', 'Vikram Patel',   'vikram.patel@datastraw.com',   p_alpha, 'SENIOR_ASSOCIATE', 2, 'Sunday', 6),

    -- Pod Beta
    (e_priya, 'EMP-201', 'Priya Nair',     'priya.nair@datastraw.com',     p_beta,  'LEAD',             2, 'Sunday', 6),
    (e_neha,  'EMP-202', 'Neha Kulkarni',  'neha.kulkarni@datastraw.com',  p_beta,  'ASSOCIATE',        2, 'Sunday', 6),
    (e_arjun, 'EMP-203', 'Arjun Reddy',    'arjun.reddy@datastraw.com',    p_beta,  'ASSOCIATE',        2, 'Sunday', 6),
    (e_divya, 'EMP-204', 'Divya Pillai',   'divya.pillai@datastraw.com',   p_beta,  'ASSOCIATE',        2, 'Sunday', 6),
    (e_rahul, 'EMP-205', 'Rahul Gupta',    'rahul.gupta@datastraw.com',    p_beta,  'ASSOCIATE',        2, 'Sunday', 6),
    (e_kunal, 'EMP-206', 'Kunal Shah',     'kunal.shah@datastraw.com',     p_beta,  'ASSOCIATE',        2, 'Sunday', 6),
    (e_tanvi, 'EMP-207', 'Tanvi Kapoor',   'tanvi.kapoor@datastraw.com',   p_beta,  'ASSOCIATE',        2, 'Sunday', 6),
    (e_varun, 'EMP-208', 'Varun Chopra',   'varun.chopra@datastraw.com',   p_beta,  'SENIOR_ASSOCIATE', 2, 'Sunday', 6),

    -- Pod Gamma
    (e_rohan, 'EMP-301', 'Rohan Verma',    'rohan.verma@datastraw.com',    p_gamma, 'LEAD',             2, 'Sunday', 6),
    (e_kavit, 'EMP-302', 'Kavita Menon',   'kavita.menon@datastraw.com',   p_gamma, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_amitt, 'EMP-303', 'Amit Trivedi',   'amit.trivedi@datastraw.com',   p_gamma, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_shrey, 'EMP-304', 'Shreya Ghosh',   'shreya.ghosh@datastraw.com',   p_gamma, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_ritus, 'EMP-305', 'Ritu Singhania', 'ritu.singhania@datastraw.com', p_gamma, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_harsh, 'EMP-306', 'Harsh Vardhan',  'harsh.vardhan@datastraw.com',  p_gamma, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_swati, 'EMP-307', 'Swati Deshmukh', 'swati.deshmukh@datastraw.com', p_gamma, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_nikhi, 'EMP-308', 'Nikhil Bhat',    'nikhil.bhat@datastraw.com',    p_gamma, 'SENIOR_ASSOCIATE', 2, 'Sunday', 6),

    -- Pod Delta
    (e_anany, 'EMP-401', 'Ananya Iyer',    'ananya.iyer@datastraw.com',    p_delta, 'LEAD',             2, 'Sunday', 6),
    (e_karan, 'EMP-402', 'Karan Malhotra', 'karan.malhotra@datastraw.com', p_delta, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_ishaa, 'EMP-403', 'Ishaan Roy',     'ishaan.roy@datastraw.com',     p_delta, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_simra, 'EMP-404', 'Simran Kaur',    'simran.kaur@datastraw.com',    p_delta, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_gaura, 'EMP-405', 'Gaurav Nambiar', 'gaurav.nambiar@datastraw.com', p_delta, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_preet, 'EMP-406', 'Preeti Saxena',  'preeti.saxena@datastraw.com',  p_delta, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_tusha, 'EMP-407', 'Tushar Jain',    'tushar.jain@datastraw.com',    p_delta, 'ASSOCIATE',        2, 'Sunday', 6),
    (e_mansi, 'EMP-408', 'Mansi Agarwal',  'mansi.agarwal@datastraw.com',  p_delta, 'SENIOR_ASSOCIATE', 2, 'Sunday', 6);

    -- Update Pod Leads
    UPDATE pods SET lead_employee_id = e_aarav WHERE id = p_alpha;
    UPDATE pods SET lead_employee_id = e_priya WHERE id = p_beta;
    UPDATE pods SET lead_employee_id = e_rohan WHERE id = p_gamma;
    UPDATE pods SET lead_employee_id = e_anany WHERE id = p_delta;

    -- 3. Insert Processes
    INSERT INTO processes (id, name, code, description) VALUES
    (pr_cs,  'Customer Support',           'CS',  'Omnichannel real-time customer care, live chat, ticketing and voice support.'),
    (pr_acc, 'Abandoned Cart Conversion',  'ACC', 'Outbound engagement, recovery campaigns and abandoned checkout follow-up.'),
    (pr_ndr, 'Non-Delivery Report Ops',    'NDR', 'RTO mitigation, address verification, courier re-attempt coordination.'),
    (pr_ret, 'Retention & VIP Care',       'RET', 'Post-purchase loyalty nurturing, subscription renewal, customer re-activation.');

    -- 4. Insert 15 Brands
    INSERT INTO brands (id, name, code, tier_or_sla) VALUES
    (b_aura,   'Aura Skin',          'BR-AURA',   'Tier 1 - 365-Day High Availability SLA'),
    (b_keto,   'KetoBites',          'BR-KETO',   'Tier 2 - Daily Operations (Holidays Off)'),
    (b_velvet, 'Velvet Luxe',        'BR-VELVET', 'Tier 2 - Daily Operations (Holidays Off)'),
    (b_urban,  'Urban Brew Coffee',  'BR-URBAN',  'Tier 2 - Daily Operations (Holidays Off)'),
    (b_pure,   'PureGlow Botanicals','BR-PURE',   'Tier 2 - Daily Operations (Holidays Off)'),
    (b_nutri,  'NutriVibe Active',   'BR-NUTRI',  'Tier 3 - Standard Business Days (Sundays/Holidays Off)'),
    (b_chrono, 'ChronoCraft Watches','BR-CHRONO', 'Tier 2 - Daily Operations (Holidays Off)'),
    (b_flex,   'FlexFit Activewear', 'BR-FLEX',   'Tier 2 - Daily Operations (Holidays Off)'),
    (b_bloom,  'Bloom Decor',        'BR-BLOOM',  'Tier 3 - Standard Business Days'),
    (b_spark,  'Sparkle Oral Care',  'BR-SPARK',  'Tier 3 - Standard Business Days'),
    (b_cozy,   'CozyHome Comfort',   'BR-COZY',   'Tier 3 - Standard Business Days'),
    (b_aqua,   'AquaPure Filters',   'BR-AQUA',   'Tier 3 - Standard Business Days'),
    (b_zenith, 'Zenith High-Tech',   'BR-ZENITH', 'Tier 1 - Enterprise 365 Continuous Multi-Process SLA'),
    (b_pulse,  'Pulse 24/7 Health',  'BR-PULSE',  'Tier 1 - 365 Continuous 2-Resource Redundant SLA'),
    (b_nova,   'Nova Audio Tech',    'BR-NOVA',   'Tier 1 - Multi-Resource Tri-Process SLA');

    -- 5. Insert Brand Processes
    INSERT INTO brand_processes (id, brand_id, process_id, required_headcount_per_day) VALUES
    -- Single-Resource Brands (~80%)
    (bp_aura_cs,   b_aura,   pr_cs,  1),
    (bp_aura_acc,  b_aura,   pr_acc, 1),
    (bp_keto_cs,   b_keto,   pr_cs,  1),
    (bp_velvet_cs, b_velvet, pr_cs,  1),
    (bp_urban_cs,  b_urban,  pr_cs,  1),
    (bp_pure_cs,   b_pure,   pr_cs,  1),
    (bp_nutri_ndr, b_nutri,  pr_ndr, 1),
    (bp_chrono_cs, b_chrono, pr_cs,  1),
    (bp_flex_cs,   b_flex,   pr_cs,  1),
    (bp_bloom_cs,  b_bloom,  pr_cs,  1),
    (bp_spark_cs,  b_spark,  pr_cs,  1),
    (bp_cozy_ndr,  b_cozy,   pr_ndr, 1),
    (bp_aqua_cs,   b_aqua,   pr_cs,  1),
    -- Multi-Resource Brands (~20%)
    (bp_zen_cs,    b_zenith, pr_cs,  1),
    (bp_zen_acc,   b_zenith, pr_acc, 1),
    (bp_zen_ndr,   b_zenith, pr_ndr, 1),
    (bp_pulse_cs,  b_pulse,  pr_cs,  1),
    (bp_nova_cs,   b_nova,   pr_cs,  1),
    (bp_nova_ndr,  b_nova,   pr_ndr, 1),
    (bp_nova_acc,  b_nova,   pr_acc, 1);

    -- 6. Insert Operating Calendars
    -- 365 Days Continuous Operations (Sundays & Public Holidays ON)
    INSERT INTO operating_calendars (brand_process_id, calendar_type, operates_on_sunday, operates_on_saturday, operates_on_public_holidays) VALUES
    (bp_aura_cs,   'CONTINUOUS_365',          TRUE,  TRUE,  TRUE),
    (bp_zen_cs,    'CONTINUOUS_365',          TRUE,  TRUE,  TRUE),
    (bp_pulse_cs,  'CONTINUOUS_365',          TRUE,  TRUE,  TRUE),
    (bp_nova_cs,   'CONTINUOUS_365',          TRUE,  TRUE,  TRUE),

    -- Daily Operations (Saturday & Sunday ON, Public Holidays OFF)
    (bp_aura_acc,  'EXCLUDE_PUBLIC_HOLIDAYS', TRUE,  TRUE,  FALSE),
    (bp_keto_cs,   'EXCLUDE_PUBLIC_HOLIDAYS', TRUE,  TRUE,  FALSE),
    (bp_velvet_cs, 'EXCLUDE_PUBLIC_HOLIDAYS', TRUE,  TRUE,  FALSE),
    (bp_urban_cs,  'EXCLUDE_PUBLIC_HOLIDAYS', TRUE,  TRUE,  FALSE),
    (bp_pure_cs,   'EXCLUDE_PUBLIC_HOLIDAYS', TRUE,  TRUE,  FALSE),
    (bp_chrono_cs, 'EXCLUDE_PUBLIC_HOLIDAYS', TRUE,  TRUE,  FALSE),
    (bp_flex_cs,   'EXCLUDE_PUBLIC_HOLIDAYS', TRUE,  TRUE,  FALSE),
    (bp_zen_acc,   'EXCLUDE_PUBLIC_HOLIDAYS', TRUE,  TRUE,  FALSE),
    (bp_nova_acc,  'EXCLUDE_PUBLIC_HOLIDAYS', TRUE,  TRUE,  FALSE),

    -- Standard Business Days (Saturday ON, Sunday OFF, Public Holidays OFF)
    (bp_nutri_ndr, 'BUSINESS_DAYS_ONLY',      FALSE, TRUE,  FALSE),
    (bp_bloom_cs,  'BUSINESS_DAYS_ONLY',      FALSE, TRUE,  FALSE),
    (bp_spark_cs,  'BUSINESS_DAYS_ONLY',      FALSE, TRUE,  FALSE),
    (bp_cozy_ndr,  'BUSINESS_DAYS_ONLY',      FALSE, TRUE,  FALSE),
    (bp_aqua_cs,   'BUSINESS_DAYS_ONLY',      FALSE, TRUE,  FALSE),
    (bp_zen_ndr,   'BUSINESS_DAYS_ONLY',      FALSE, TRUE,  FALSE),
    (bp_nova_ndr,  'BUSINESS_DAYS_ONLY',      FALSE, TRUE,  FALSE);

    -- 7. Insert Employee Assignments
    -- Single-Resource Brands (Sole primary dedicated handler)
    INSERT INTO employee_assignments (employee_id, brand_process_id, allocation_role, is_primary) VALUES
    (e_sneha, bp_aura_cs,   'PRIMARY', TRUE),
    (e_sneha, bp_aura_acc,  'PRIMARY', TRUE), -- Sneha manages both CS and ACC for Aura Skin
    (e_kabir, bp_keto_cs,   'PRIMARY', TRUE),
    (e_pooja, bp_velvet_cs, 'PRIMARY', TRUE),
    (e_siddh, bp_urban_cs,  'PRIMARY', TRUE),
    (e_meera, bp_pure_cs,   'PRIMARY', TRUE),
    (e_adity, bp_nutri_ndr, 'PRIMARY', TRUE),
    (e_neha,  bp_chrono_cs, 'PRIMARY', TRUE),
    (e_arjun, bp_flex_cs,   'PRIMARY', TRUE),
    (e_divya, bp_bloom_cs,  'PRIMARY', TRUE),
    (e_kavit, bp_spark_cs,  'PRIMARY', TRUE),
    (e_amitt, bp_cozy_ndr,  'PRIMARY', TRUE),
    (e_shrey, bp_aqua_cs,   'PRIMARY', TRUE),

    -- Multi-Resource Brand: Zenith High-Tech (3 distinct employees for 3 distinct processes)
    (e_rahul, bp_zen_cs,    'PRIMARY', TRUE),
    (e_kunal, bp_zen_acc,   'PRIMARY', TRUE),
    (e_tanvi, bp_zen_ndr,   'PRIMARY', TRUE),

    -- Multi-Resource Brand: Pulse 24/7 (2 employees sharing CS process for continuous coverage)
    (e_ritus, bp_pulse_cs,  'PRIMARY',   TRUE),
    (e_harsh, bp_pulse_cs,  'SECONDARY', FALSE),

    -- Multi-Resource Brand: Nova Audio Tech (3 employees)
    (e_karan, bp_nova_cs,   'PRIMARY', TRUE),
    (e_ishaa, bp_nova_ndr,  'PRIMARY', TRUE),
    (e_simra, bp_nova_acc,  'PRIMARY', TRUE),

    -- Floating Backups within Pods (Cross-Trained resources for gap resolution)
    (e_vikra, bp_aura_cs,   'FLOATING_BACKUP', FALSE),
    (e_vikra, bp_keto_cs,   'FLOATING_BACKUP', FALSE),
    (e_varun, bp_zen_cs,    'FLOATING_BACKUP', FALSE),
    (e_varun, bp_chrono_cs, 'FLOATING_BACKUP', FALSE),
    (e_nikhi, bp_pulse_cs,  'FLOATING_BACKUP', FALSE),
    (e_nikhi, bp_spark_cs,  'FLOATING_BACKUP', FALSE),
    (e_mansi, bp_nova_cs,   'FLOATING_BACKUP', FALSE);

    -- 8. Insert Availability & Planned Leaves (Sample Month: November 2026)
    -- Public Holidays in Nov 2026:
    -- 2026-11-12: Diwali / Festival of Lights (All non-365 brands off)
    -- 2026-11-15: Guru Nanak Jayanti
    INSERT INTO employee_availability (employee_id, date, availability_type, approval_status, reason)
    SELECT id, '2026-11-12'::date, 'PUBLIC_HOLIDAY', 'APPROVED', 'Diwali Festival' FROM employees;

    INSERT INTO employee_availability (employee_id, date, availability_type, approval_status, reason)
    SELECT id, '2026-11-15'::date, 'PUBLIC_HOLIDAY', 'APPROVED', 'Guru Nanak Jayanti' FROM employees;

    -- Planned Personal Leaves & Comp-offs:
    -- Scenario 1: Sneha Rao (sole resource of 365-day brand Aura Skin) has approved leave on Nov 18-19!
    -- This deliberately creates the classic SPOF gap to test the conflict detector and backup resolver.
    INSERT INTO employee_availability (employee_id, date, availability_type, approval_status, reason) VALUES
    (e_sneha, '2026-11-18', 'PLANNED_LEAVE', 'APPROVED', 'Family emergency leave'),
    (e_sneha, '2026-11-19', 'PLANNED_LEAVE', 'APPROVED', 'Family emergency leave'),

    -- Scenario 2: Rahul Gupta (Zenith CS) takes approved leave on Nov 22
    (e_rahul, '2026-11-22', 'PLANNED_LEAVE', 'APPROVED', 'Personal medical appointment'),

    -- Scenario 3: Tanvi Kapoor takes comp-off on Nov 08
    (e_tanvi, '2026-11-08', 'COMP_OFF',      'APPROVED', 'Compensatory off for weekend deployment'),

    -- Scenario 4: Kabir Mehta takes vacation on Nov 25
    (e_kabir, '2026-11-25', 'PLANNED_LEAVE', 'APPROVED', 'Annual casual leave');

END $$;
