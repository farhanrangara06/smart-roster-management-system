-- Migration: 001_initial_schema.sql
-- Smart Roster Management System Schema

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PODS
CREATE TABLE IF NOT EXISTS pods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    lead_employee_id UUID,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. EMPLOYEES
CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_code VARCHAR(50) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    pod_id UUID REFERENCES pods(id) ON DELETE SET NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'ASSOCIATE', -- 'LEAD', 'SENIOR_ASSOCIATE', 'ASSOCIATE'
    weekly_off_quota INT NOT NULL DEFAULT 2, -- Typically 2 days off per week
    default_weekly_off_day VARCHAR(20) DEFAULT 'Sunday',
    max_consecutive_days INT NOT NULL DEFAULT 6,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add Pod Lead constraint
ALTER TABLE pods
    DROP CONSTRAINT IF EXISTS fk_pods_lead_employee,
    ADD CONSTRAINT fk_pods_lead_employee 
    FOREIGN KEY (lead_employee_id) REFERENCES employees(id) ON DELETE SET NULL;

-- 3. BRANDS
CREATE TABLE IF NOT EXISTS brands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL UNIQUE,
    code VARCHAR(50) NOT NULL UNIQUE,
    tier_or_sla TEXT DEFAULT 'Standard D2C SLA',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. PROCESSES
CREATE TABLE IF NOT EXISTS processes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. BRAND_PROCESSES
CREATE TABLE IF NOT EXISTS brand_processes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_id UUID NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
    process_id UUID NOT NULL REFERENCES processes(id) ON DELETE CASCADE,
    required_headcount_per_day INT NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_brand_process UNIQUE (brand_id, process_id)
);

-- 6. OPERATING_CALENDARS
CREATE TABLE IF NOT EXISTS operating_calendars (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_process_id UUID NOT NULL REFERENCES brand_processes(id) ON DELETE CASCADE,
    calendar_type VARCHAR(50) NOT NULL DEFAULT 'BUSINESS_DAYS_ONLY', 
    -- 'CONTINUOUS_365', 'EXCLUDE_PUBLIC_HOLIDAYS', 'BUSINESS_DAYS_ONLY', 'CUSTOM'
    operates_on_sunday BOOLEAN NOT NULL DEFAULT FALSE,
    operates_on_saturday BOOLEAN NOT NULL DEFAULT FALSE,
    operates_on_public_holidays BOOLEAN NOT NULL DEFAULT FALSE,
    custom_override_dates JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_brand_process_calendar UNIQUE (brand_process_id)
);

-- 7. EMPLOYEE_ASSIGNMENTS
CREATE TABLE IF NOT EXISTS employee_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    brand_process_id UUID NOT NULL REFERENCES brand_processes(id) ON DELETE CASCADE,
    allocation_role VARCHAR(50) NOT NULL DEFAULT 'PRIMARY', -- 'PRIMARY', 'SECONDARY', 'FLOATING_BACKUP'
    is_primary BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_employee_brand_process UNIQUE (employee_id, brand_process_id)
);

-- 8. EMPLOYEE_AVAILABILITY (Leaves, Public Holidays, Comp-offs)
CREATE TABLE IF NOT EXISTS employee_availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    availability_type VARCHAR(50) NOT NULL DEFAULT 'AVAILABLE',
    -- 'AVAILABLE', 'WEEKLY_OFF', 'PLANNED_LEAVE', 'COMP_OFF', 'PUBLIC_HOLIDAY'
    approval_status VARCHAR(50) NOT NULL DEFAULT 'APPROVED',
    -- 'PENDING', 'APPROVED', 'REJECTED'
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_employee_date_availability UNIQUE (employee_id, date)
);

-- 9. ROSTERS
CREATE TABLE IF NOT EXISTS rosters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    year INT NOT NULL,
    month INT NOT NULL, -- 1 to 12
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    -- 'DRAFT', 'GENERATING', 'VALIDATED_WITH_CONFLICTS', 'VALIDATED_CLEAN', 'PUBLISHED'
    total_shifts INT NOT NULL DEFAULT 0,
    total_conflicts INT NOT NULL DEFAULT 0,
    generated_at TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_roster_year_month UNIQUE (year, month)
);

-- 10. ROSTER_ASSIGNMENTS
CREATE TABLE IF NOT EXISTS roster_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    roster_id UUID NOT NULL REFERENCES rosters(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    brand_process_id UUID REFERENCES brand_processes(id) ON DELETE SET NULL,
    date DATE NOT NULL,
    shift_status VARCHAR(50) NOT NULL DEFAULT 'WORKING',
    -- 'WORKING', 'WEEKLY_OFF', 'LEAVE', 'COMP_OFF', 'HOLIDAY', 'STANDBY'
    is_manual_override BOOLEAN NOT NULL DEFAULT FALSE,
    override_reason TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_roster_employee_date UNIQUE (roster_id, employee_id, date)
);

-- 11. ROSTER_CONFLICTS
CREATE TABLE IF NOT EXISTS roster_conflicts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    roster_id UUID NOT NULL REFERENCES rosters(id) ON DELETE CASCADE,
    severity VARCHAR(50) NOT NULL DEFAULT 'CRITICAL_HARD_STOP',
    -- 'CRITICAL_HARD_STOP', 'WARNING_SOFT_CONSTRAINT', 'INFORMATIONAL'
    conflict_type VARCHAR(100) NOT NULL,
    conflict_date DATE NOT NULL,
    brand_process_id UUID REFERENCES brand_processes(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    resolution_suggestions JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_roster_assignments_roster_date ON roster_assignments(roster_id, date);
CREATE INDEX IF NOT EXISTS idx_roster_assignments_emp_date ON roster_assignments(employee_id, date);
CREATE INDEX IF NOT EXISTS idx_roster_assignments_bp_date ON roster_assignments(brand_process_id, date);
CREATE INDEX IF NOT EXISTS idx_employee_availability_emp_date ON employee_availability(employee_id, date);
CREATE INDEX IF NOT EXISTS idx_roster_conflicts_roster ON roster_conflicts(roster_id, severity, is_resolved);

-- Enable RLS and setup permissive policies for direct/authenticated operations
ALTER TABLE pods ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE brand_processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE operating_calendars ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE rosters ENABLE ROW LEVEL SECURITY;
ALTER TABLE roster_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE roster_conflicts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on pods" ON pods FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read on employees" ON employees FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read on brands" ON brands FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read on processes" ON processes FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read on brand_processes" ON brand_processes FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read on operating_calendars" ON operating_calendars FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read on employee_assignments" ON employee_assignments FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read on employee_availability" ON employee_availability FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read on rosters" ON rosters FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read on roster_assignments" ON roster_assignments FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read on roster_conflicts" ON roster_conflicts FOR ALL TO PUBLIC USING (true) WITH CHECK (true);
