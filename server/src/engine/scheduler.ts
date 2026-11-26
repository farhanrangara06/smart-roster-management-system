import {
  BrandProcess,
  Employee,
  EmployeeAssignment,
  EmployeeAvailability,
  RosterAssignment,
  RosterConflict,
  SchedulingContext,
} from '../types/index.js';
import { doesBrandProcessOperate, isSunday, isSaturday } from './rules.js';
import { validateRoster } from './validator.js';

export interface GenerationResult {
  assignments: RosterAssignment[];
  conflicts: RosterConflict[];
}

export function generateMonthlyRoster(
  rosterId: string,
  context: SchedulingContext
): GenerationResult {
  const {
    dates,
    employees,
    brandProcesses,
    assignments,
    availabilities,
  } = context;

  // Key: `${employeeId}_${date}` -> RosterAssignment
  const assignmentMap = new Map<string, RosterAssignment>();

  // Helper set for public holidays
  const holidayDateMap = new Set<string>();
  for (const a of availabilities) {
    if (a.availability_type === 'PUBLIC_HOLIDAY') {
      holidayDateMap.add(a.date);
    }
  }

  // Pre-index assignments by brand_process_id
  const bpAssignments = new Map<string, EmployeeAssignment[]>();
  for (const a of assignments) {
    if (!bpAssignments.has(a.brand_process_id)) {
      bpAssignments.set(a.brand_process_id, []);
    }
    bpAssignments.get(a.brand_process_id)!.push(a);
  }

  // Pre-index primary brand process for each employee
  const empPrimaryBp = new Map<string, BrandProcess>();
  for (const a of assignments) {
    if (a.is_primary) {
      const bp = brandProcesses.find((p) => p.id === a.brand_process_id);
      if (bp) empPrimaryBp.set(a.employee_id, bp);
    }
  }

  // Track consecutive working days and total working shifts per employee
  const empConsecutiveWork = new Map<string, number>();
  const empTotalWork = new Map<string, number>();
  for (const emp of employees) {
    empConsecutiveWork.set(emp.id, 0);
    empTotalWork.set(emp.id, 0);
  }

  // -------------------------------------------------------------
  // PASS 1: Base Layer - Pre-book Approved Leaves & Comp-offs
  // -------------------------------------------------------------
  for (const avail of availabilities) {
    if (avail.approval_status !== 'APPROVED') continue;

    if (avail.availability_type === 'PLANNED_LEAVE' || avail.availability_type === 'COMP_OFF') {
      const key = `${avail.employee_id}_${avail.date}`;
      assignmentMap.set(key, {
        roster_id: rosterId,
        employee_id: avail.employee_id,
        brand_process_id: null,
        date: avail.date,
        shift_status: avail.availability_type === 'PLANNED_LEAVE' ? 'LEAVE' : 'COMP_OFF',
        override_reason: avail.reason || 'Approved leave record',
      });
    }
  }

  // -------------------------------------------------------------
  // PASS 2: Single-Resource Brand Hard-Anchor (Priority 1)
  // -------------------------------------------------------------
  for (const bp of brandProcesses) {
    if (!bp.is_active) continue;
    const assignedList = bpAssignments.get(bp.id) || [];
    const primaryAssigned = assignedList.filter((a) => a.is_primary);

    // Is this a single-resource assignment?
    if (primaryAssigned.length === 1) {
      const primaryEmpId = primaryAssigned[0].employee_id;
      const emp = employees.find((e) => e.id === primaryEmpId);
      if (!emp) continue;

      for (const dateStr of dates) {
        const key = `${primaryEmpId}_${dateStr}`;
        const existing = assignmentMap.get(key);

        // If employee is already on approved leave/comp-off, do not overwrite!
        if (existing && ['LEAVE', 'COMP_OFF'].includes(existing.shift_status)) {
          continue;
        }

        const isHoliday = holidayDateMap.has(dateStr);
        const operates = doesBrandProcessOperate(bp, dateStr, isHoliday);

        if (operates) {
          // Hard anchor: Employee works on this operating day
          assignmentMap.set(key, {
            roster_id: rosterId,
            employee_id: primaryEmpId,
            brand_process_id: bp.id,
            date: dateStr,
            shift_status: 'WORKING',
          });
          empConsecutiveWork.set(primaryEmpId, (empConsecutiveWork.get(primaryEmpId) || 0) + 1);
          empTotalWork.set(primaryEmpId, (empTotalWork.get(primaryEmpId) || 0) + 1);
        } else {
          // Brand does NOT operate today
          const status = isHoliday ? 'HOLIDAY' : 'WEEKLY_OFF';
          assignmentMap.set(key, {
            roster_id: rosterId,
            employee_id: primaryEmpId,
            brand_process_id: null,
            date: dateStr,
            shift_status: status,
          });
          empConsecutiveWork.set(primaryEmpId, 0); // reset streak
        }
      }
    }
  }

  // -------------------------------------------------------------
  // PASS 3: Multi-Resource Brands & Processes Balancing (Priority 2)
  // -------------------------------------------------------------
  for (const bp of brandProcesses) {
    if (!bp.is_active) continue;
    const assignedList = bpAssignments.get(bp.id) || [];
    const primaryAssigned = assignedList.filter((a) => a.is_primary || a.allocation_role === 'SECONDARY');

    // Multi-resource case
    if (primaryAssigned.length > 1) {
      const required = bp.required_headcount_per_day || 1;

      for (const dateStr of dates) {
        const isHoliday = holidayDateMap.has(dateStr);
        const operates = doesBrandProcessOperate(bp, dateStr, isHoliday);

        if (!operates) {
          // Brand is closed today; assign weekly off or holiday to assigned staff
          for (const a of primaryAssigned) {
            const key = `${a.employee_id}_${dateStr}`;
            if (!assignmentMap.has(key)) {
              assignmentMap.set(key, {
                roster_id: rosterId,
                employee_id: a.employee_id,
                brand_process_id: null,
                date: dateStr,
                shift_status: isHoliday ? 'HOLIDAY' : 'WEEKLY_OFF',
              });
              empConsecutiveWork.set(a.employee_id, 0);
            }
          }
          continue;
        }

        // Brand operates today: Pick `required` employees using fairness metric
        const availableCandidates = primaryAssigned.filter((a) => {
          const key = `${a.employee_id}_${dateStr}`;
          const existing = assignmentMap.get(key);
          return !existing || !['LEAVE', 'COMP_OFF', 'WORKING'].includes(existing.shift_status);
        });

        // Score candidates (lower score = higher priority to work)
        availableCandidates.sort((a, b) => {
          const empA = employees.find((e) => e.id === a.employee_id);
          const empB = employees.find((e) => e.id === b.employee_id);

          const streakA = empConsecutiveWork.get(a.employee_id) || 0;
          const streakB = empConsecutiveWork.get(b.employee_id) || 0;
          const totalA = empTotalWork.get(a.employee_id) || 0;
          const totalB = empTotalWork.get(b.employee_id) || 0;

          // Strongly avoid if exceeding max_consecutive_days
          const limitA = empA?.max_consecutive_days || 6;
          const limitB = empB?.max_consecutive_days || 6;
          if (streakA >= limitA && streakB < limitB) return 1;
          if (streakB >= limitB && streakA < limitA) return -1;

          // Prefer employee with fewer total days worked so far
          return totalA - totalB || streakA - streakB;
        });

        // Assign top `required` candidates to WORKING
        const chosen = availableCandidates.slice(0, required);
        for (const c of chosen) {
          const key = `${c.employee_id}_${dateStr}`;
          assignmentMap.set(key, {
            roster_id: rosterId,
            employee_id: c.employee_id,
            brand_process_id: bp.id,
            date: dateStr,
            shift_status: 'WORKING',
          });
          empConsecutiveWork.set(c.employee_id, (empConsecutiveWork.get(c.employee_id) || 0) + 1);
          empTotalWork.set(c.employee_id, (empTotalWork.get(c.employee_id) || 0) + 1);
        }

        // Remaining available candidates get rotational WEEKLY_OFF
        const rest = availableCandidates.slice(required);
        for (const r of rest) {
          const key = `${r.employee_id}_${dateStr}`;
          if (!assignmentMap.has(key)) {
            assignmentMap.set(key, {
              roster_id: rosterId,
              employee_id: r.employee_id,
              brand_process_id: null,
              date: dateStr,
              shift_status: 'WEEKLY_OFF',
            });
            empConsecutiveWork.set(r.employee_id, 0);
          }
        }
      }
    }
  }

  // -------------------------------------------------------------
  // PASS 4: Fill remaining floating/unassigned employee slots
  // -------------------------------------------------------------
  for (const emp of employees) {
    for (const dateStr of dates) {
      const key = `${emp.id}_${dateStr}`;
      if (!assignmentMap.has(key)) {
        const isHoliday = holidayDateMap.has(dateStr);
        const daySunday = isSunday(dateStr);
        const daySaturday = isSaturday(dateStr);

        // If it's a holiday, give HOLIDAY
        if (isHoliday) {
          assignmentMap.set(key, {
            roster_id: rosterId,
            employee_id: emp.id,
            brand_process_id: null,
            date: dateStr,
            shift_status: 'HOLIDAY',
          });
          empConsecutiveWork.set(emp.id, 0);
        } else if (daySunday || daySaturday) {
          // Default weekly off on weekend if not assigned
          assignmentMap.set(key, {
            roster_id: rosterId,
            employee_id: emp.id,
            brand_process_id: null,
            date: dateStr,
            shift_status: 'WEEKLY_OFF',
          });
          empConsecutiveWork.set(emp.id, 0);
        } else {
          // Floating standby on weekdays
          assignmentMap.set(key, {
            roster_id: rosterId,
            employee_id: emp.id,
            brand_process_id: null,
            date: dateStr,
            shift_status: 'STANDBY',
          });
        }
      }
    }
  }

  // Convert map to array
  const assignmentsArray = Array.from(assignmentMap.values());

  // -------------------------------------------------------------
  // PASS 5: Run Full Conflict & Coverage Validation
  // -------------------------------------------------------------
  const conflicts = validateRoster({
    rosterId,
    dates,
    employees,
    brandProcesses,
    assignments,
    availabilities,
    rosterAssignments: assignmentsArray,
  });

  return {
    assignments: assignmentsArray,
    conflicts,
  };
}
