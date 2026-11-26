import {
  BrandProcess,
  Employee,
  EmployeeAssignment,
  EmployeeAvailability,
  RosterAssignment,
  RosterConflict,
} from '../types/index.js';
import { doesBrandProcessOperate } from './rules.js';
import { recommendBackups } from './recommender.js';

export interface ValidationInput {
  rosterId: string;
  dates: string[];
  employees: Employee[];
  brandProcesses: BrandProcess[];
  assignments: EmployeeAssignment[];
  availabilities: EmployeeAvailability[];
  rosterAssignments: RosterAssignment[];
}

export function validateRoster(input: ValidationInput): RosterConflict[] {
  const {
    rosterId,
    dates,
    employees,
    brandProcesses,
    assignments,
    availabilities,
    rosterAssignments,
  } = input;

  const conflicts: RosterConflict[] = [];

  // Helper map: Date -> Public Holiday presence
  const holidayDateMap = new Set<string>();
  for (const a of availabilities) {
    if (a.availability_type === 'PUBLIC_HOLIDAY') {
      holidayDateMap.add(a.date);
    }
  }

  // Quick lookup maps:
  // (employeeId, date) -> RosterAssignment
  const empDateAssignments = new Map<string, RosterAssignment[]>();
  // (brandProcessId, date) -> RosterAssignment[]
  const bpDateAssignments = new Map<string, RosterAssignment[]>();

  for (const ra of rosterAssignments) {
    // emp map
    const empKey = `${ra.employee_id}_${ra.date}`;
    if (!empDateAssignments.has(empKey)) {
      empDateAssignments.set(empKey, []);
    }
    empDateAssignments.get(empKey)!.push(ra);

    // bp map
    if (ra.brand_process_id && ra.shift_status === 'WORKING') {
      const bpKey = `${ra.brand_process_id}_${ra.date}`;
      if (!bpDateAssignments.has(bpKey)) {
        bpDateAssignments.set(bpKey, []);
      }
      bpDateAssignments.get(bpKey)!.push(ra);
    }
  }

  // --- RULE 1 & 2: Coverage Gaps & Understaffing ---
  for (const bp of brandProcesses) {
    if (!bp.is_active) continue;
    const required = bp.required_headcount_per_day || 1;

    for (const dateStr of dates) {
      const isHoliday = holidayDateMap.has(dateStr);
      const operates = doesBrandProcessOperate(bp, dateStr, isHoliday);

      if (!operates) continue; // Brand is closed on this date, no coverage required

      const bpKey = `${bp.id}_${dateStr}`;
      const workingAssigned = bpDateAssignments.get(bpKey) || [];
      const scheduledCount = workingAssigned.length;

      if (scheduledCount === 0) {
        // Zero coverage deficit!
        const brandName = bp.brand?.name || 'Brand';
        const procName = bp.process?.name || 'Process';
        const recommendations = recommendBackups(
          bp,
          dateStr,
          employees,
          assignments,
          rosterAssignments
        );

        conflicts.push({
          roster_id: rosterId,
          severity: 'CRITICAL_HARD_STOP',
          conflict_type: 'GAP_ZERO_COVERAGE',
          conflict_date: dateStr,
          brand_process_id: bp.id,
          message: `Coverage Deficit: Zero employees scheduled for ${brandName} (${procName}) on ${dateStr}. Required: ${required}.`,
          resolution_suggestions: recommendations,
          is_resolved: false,
          brand_process: bp,
        });
      } else if (scheduledCount < required) {
        // Understaffed deficit
        const brandName = bp.brand?.name || 'Brand';
        const procName = bp.process?.name || 'Process';
        const recommendations = recommendBackups(
          bp,
          dateStr,
          employees,
          assignments,
          rosterAssignments
        );

        conflicts.push({
          roster_id: rosterId,
          severity: 'CRITICAL_HARD_STOP',
          conflict_type: 'GAP_UNDER_STAFFED',
          conflict_date: dateStr,
          brand_process_id: bp.id,
          message: `Understaffed: Only ${scheduledCount} of ${required} required staff scheduled for ${brandName} (${procName}) on ${dateStr}.`,
          resolution_suggestions: recommendations,
          is_resolved: false,
          brand_process: bp,
        });
      }
    }
  }

  // --- RULE 3: Employee Double-Booking ---
  for (const emp of employees) {
    for (const dateStr of dates) {
      const empKey = `${emp.id}_${dateStr}`;
      const shifts = empDateAssignments.get(empKey) || [];
      const workingShifts = shifts.filter((s) => s.shift_status === 'WORKING');

      if (workingShifts.length > 1) {
        conflicts.push({
          roster_id: rosterId,
          severity: 'CRITICAL_HARD_STOP',
          conflict_type: 'EMP_DOUBLE_BOOKED',
          conflict_date: dateStr,
          employee_id: emp.id,
          message: `Conflict: ${emp.full_name} is double-booked across ${workingShifts.length} different shifts on ${dateStr}.`,
          resolution_suggestions: [
            {
              type: 'SWAP_SHIFT',
              target_employee_id: emp.id,
              description: `Remove one conflicting shift on ${dateStr} and reassign to a secondary resource.`,
            },
          ],
          is_resolved: false,
          employee: emp,
        });
      }
    }
  }

  // --- RULE 4: Approved Leave Conflicts ---
  for (const avail of availabilities) {
    if (avail.approval_status !== 'APPROVED') continue;
    if (!['PLANNED_LEAVE', 'COMP_OFF'].includes(avail.availability_type)) continue;

    const emp = employees.find((e) => e.id === avail.employee_id);
    const empKey = `${avail.employee_id}_${avail.date}`;
    const shifts = empDateAssignments.get(empKey) || [];
    const isWorking = shifts.some((s) => s.shift_status === 'WORKING');

    if (isWorking) {
      conflicts.push({
        roster_id: rosterId,
        severity: 'CRITICAL_HARD_STOP',
        conflict_type: 'LEAVE_OVERRIDE_CONFLICT',
        conflict_date: avail.date,
        employee_id: avail.employee_id,
        message: `Leave Conflict: ${emp?.full_name || 'Employee'} has approved ${avail.availability_type.replace('_', ' ')} on ${avail.date} but is scheduled to work.`,
        resolution_suggestions: [
          {
            type: 'SWAP_SHIFT',
            target_employee_id: avail.employee_id,
            description: `Change ${emp?.full_name}'s status to ${avail.availability_type} and reassign client coverage.`,
          },
        ],
        is_resolved: false,
        employee: emp,
      });
    }
  }

  // --- RULE 5: Maximum Consecutive Working Days (Fatigue limit) ---
  for (const emp of employees) {
    const maxConsecutive = emp.max_consecutive_days || 6;
    let consecutiveCount = 0;
    let streakStartDate = '';

    for (const dateStr of dates) {
      const empKey = `${emp.id}_${dateStr}`;
      const shifts = empDateAssignments.get(empKey) || [];
      const isWorking = shifts.some((s) => s.shift_status === 'WORKING');

      if (isWorking) {
        if (consecutiveCount === 0) streakStartDate = dateStr;
        consecutiveCount++;

        if (consecutiveCount > maxConsecutive) {
          conflicts.push({
            roster_id: rosterId,
            severity: 'WARNING_SOFT_CONSTRAINT',
            conflict_type: 'MAX_CONSECUTIVE_DAYS',
            conflict_date: dateStr,
            employee_id: emp.id,
            message: `Labor Standard Warning: ${emp.full_name} has worked ${consecutiveCount} consecutive days without a break (limit: ${maxConsecutive} days, started ${streakStartDate}).`,
            resolution_suggestions: [
              {
                type: 'SWAP_SHIFT',
                target_employee_id: emp.id,
                description: `Insert a Weekly Off on ${dateStr} and swap coverage with a team member.`,
              },
            ],
            is_resolved: false,
            employee: emp,
          });
          // Reset streak to avoid repeat warnings for the same contiguous block
          consecutiveCount = 0;
        }
      } else {
        consecutiveCount = 0;
      }
    }
  }

  return conflicts;
}
