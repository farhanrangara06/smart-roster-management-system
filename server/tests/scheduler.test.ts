import { describe, it, expect } from 'vitest';
import { generateMonthlyRoster } from '../src/engine/scheduler.js';
import { validateRoster } from '../src/engine/validator.js';
import {
  Brand,
  BrandProcess,
  Employee,
  EmployeeAssignment,
  EmployeeAvailability,
  OperatingCalendar,
  Process,
  SchedulingContext,
} from '../src/types/index.js';

describe('Domain Engine: Scheduler & Constraint Validator', () => {
  const dummyBrand: Brand = {
    id: 'b-1',
    name: 'Aura Skin',
    code: 'BR-AURA',
    tier_or_sla: '365 Continuous',
    is_active: true,
  };

  const dummyProcess: Process = {
    id: 'pr-1',
    name: 'Customer Support',
    code: 'CS',
  };

  const dummy365Calendar: OperatingCalendar = {
    id: 'cal-1',
    brand_process_id: 'bp-1',
    calendar_type: 'CONTINUOUS_365',
    operates_on_sunday: true,
    operates_on_saturday: true,
    operates_on_public_holidays: true,
    custom_override_dates: [],
  };

  const dummyBrandProcess: BrandProcess = {
    id: 'bp-1',
    brand_id: 'b-1',
    process_id: 'pr-1',
    required_headcount_per_day: 1,
    is_active: true,
    brand: dummyBrand,
    process: dummyProcess,
    operating_calendar: dummy365Calendar,
  };

  const dummyEmployee: Employee = {
    id: 'emp-1',
    employee_code: 'EMP-102',
    full_name: 'Sneha Rao',
    email: 'sneha@datastraw.com',
    pod_id: 'pod-1',
    role: 'ASSOCIATE',
    weekly_off_quota: 2,
    default_weekly_off_day: 'Sunday',
    max_consecutive_days: 6,
    is_active: true,
  };

  const dummyBackup: Employee = {
    id: 'emp-2',
    employee_code: 'EMP-108',
    full_name: 'Vikram Patel',
    email: 'vikram@datastraw.com',
    pod_id: 'pod-1',
    role: 'SENIOR_ASSOCIATE',
    weekly_off_quota: 2,
    default_weekly_off_day: 'Sunday',
    max_consecutive_days: 6,
    is_active: true,
  };

  const dummyAssignments: EmployeeAssignment[] = [
    {
      id: 'as-1',
      employee_id: 'emp-1',
      brand_process_id: 'bp-1',
      allocation_role: 'PRIMARY',
      is_primary: true,
    },
    {
      id: 'as-2',
      employee_id: 'emp-2',
      brand_process_id: 'bp-1',
      allocation_role: 'FLOATING_BACKUP',
      is_primary: false,
    },
  ];

  it('generates working shifts on continuous 365 operating days for single-resource brand', () => {
    const dates = ['2026-11-01', '2026-11-02', '2026-11-03'];
    const context: SchedulingContext = {
      year: 2026,
      month: 11,
      daysInMonth: 3,
      dates,
      employees: [dummyEmployee],
      pods: [],
      brands: [dummyBrand],
      processes: [dummyProcess],
      brandProcesses: [dummyBrandProcess],
      assignments: [dummyAssignments[0]],
      availabilities: [],
    };

    const result = generateMonthlyRoster('roster-1', context);
    expect(result.assignments.length).toBe(3);
    expect(result.assignments.every((a) => a.shift_status === 'WORKING')).toBe(true);
    expect(result.conflicts.length).toBe(0);
  });

  it('detects GAP_ZERO_COVERAGE when single-resource employee is on approved leave and suggests floating backup', () => {
    const dates = ['2026-11-18'];
    const leaveAvailability: EmployeeAvailability = {
      id: 'av-1',
      employee_id: 'emp-1',
      date: '2026-11-18',
      availability_type: 'PLANNED_LEAVE',
      approval_status: 'APPROVED',
      reason: 'Emergency Leave',
    };

    const context: SchedulingContext = {
      year: 2026,
      month: 11,
      daysInMonth: 1,
      dates,
      employees: [dummyEmployee, dummyBackup],
      pods: [],
      brands: [dummyBrand],
      processes: [dummyProcess],
      brandProcesses: [dummyBrandProcess],
      assignments: dummyAssignments,
      availabilities: [leaveAvailability],
    };

    const result = generateMonthlyRoster('roster-1', context);

    // Sneha should have LEAVE
    const snehaShift = result.assignments.find((a) => a.employee_id === 'emp-1');
    expect(snehaShift?.shift_status).toBe('LEAVE');

    // Should detect zero coverage conflict on 2026-11-18
    expect(result.conflicts.length).toBeGreaterThan(0);
    const gapConflict = result.conflicts.find((c) => c.conflict_type === 'GAP_ZERO_COVERAGE');
    expect(gapConflict).toBeDefined();
    expect(gapConflict?.severity).toBe('CRITICAL_HARD_STOP');

    // Check backup suggestions
    expect(gapConflict?.resolution_suggestions.length).toBeGreaterThan(0);
    const topSuggestion = gapConflict?.resolution_suggestions[0];
    expect(topSuggestion?.target_employee_id).toBe('emp-2'); // Vikram Patel
    expect(topSuggestion?.description).toContain('Vikram Patel');
  });

  it('flags warning when an employee exceeds max consecutive working days', () => {
    // 7 continuous working days
    const dates = [
      '2026-11-01',
      '2026-11-02',
      '2026-11-03',
      '2026-11-04',
      '2026-11-05',
      '2026-11-06',
      '2026-11-07',
    ];

    const context: SchedulingContext = {
      year: 2026,
      month: 11,
      daysInMonth: 7,
      dates,
      employees: [dummyEmployee],
      pods: [],
      brands: [dummyBrand],
      processes: [dummyProcess],
      brandProcesses: [dummyBrandProcess],
      assignments: [dummyAssignments[0]],
      availabilities: [],
    };

    const result = generateMonthlyRoster('roster-1', context);
    const consecutiveWarning = result.conflicts.find(
      (c) => c.conflict_type === 'MAX_CONSECUTIVE_DAYS'
    );
    expect(consecutiveWarning).toBeDefined();
    expect(consecutiveWarning?.severity).toBe('WARNING_SOFT_CONSTRAINT');
  });
});
