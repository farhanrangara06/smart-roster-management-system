import {
  BrandProcess,
  Employee,
  EmployeeAssignment,
  ResolutionSuggestion,
  RosterAssignment,
} from '../types/index.js';

export interface CandidateScore {
  employee: Employee;
  score: number;
  reason: string;
}

/**
 * Finds and ranks potential replacement employees when a coverage gap occurs.
 */
export function recommendBackups(
  brandProcess: BrandProcess,
  dateStr: string,
  employees: Employee[],
  assignments: EmployeeAssignment[],
  currentRosterAssignments: RosterAssignment[]
): ResolutionSuggestion[] {
  const suggestions: ResolutionSuggestion[] = [];

  // 1. Identify all employees who already have an active 'WORKING' or 'LEAVE' shift on dateStr
  const unavailableEmployeeIds = new Set<string>();
  const busyEmployeeIds = new Set<string>();

  for (const ra of currentRosterAssignments) {
    if (ra.date === dateStr) {
      if (['LEAVE', 'COMP_OFF'].includes(ra.shift_status)) {
        unavailableEmployeeIds.add(ra.employee_id);
      } else if (ra.shift_status === 'WORKING') {
        busyEmployeeIds.add(ra.employee_id);
      }
    }
  }

  // 2. Score candidate employees
  const scoredCandidates: CandidateScore[] = [];

  for (const emp of employees) {
    if (!emp.is_active) continue;
    if (unavailableEmployeeIds.has(emp.id)) continue; // on leave

    // Check if employee has explicit assignment (FLOATING_BACKUP or SECONDARY) to this brand process
    const directAssignment = assignments.find(
      (a) => a.employee_id === emp.id && a.brand_process_id === brandProcess.id
    );

    let score = 0;
    const reasons: string[] = [];

    if (directAssignment) {
      if (directAssignment.allocation_role === 'FLOATING_BACKUP') {
        score += 50;
        reasons.push('Designated floating backup for this brand');
      } else if (directAssignment.allocation_role === 'SECONDARY') {
        score += 40;
        reasons.push('Secondary assigned operator');
      }
    }

    // Prefer employees in the same pod as the primary brand/pod
    // Find pod of the primary employee for this brand process
    const primaryAssign = assignments.find(
      (a) => a.brand_process_id === brandProcess.id && a.is_primary
    );
    const primaryEmp = primaryAssign ? employees.find((e) => e.id === primaryAssign.employee_id) : null;

    if (primaryEmp && primaryEmp.pod_id === emp.pod_id) {
      score += 25;
      reasons.push('Belongs to the same operational pod');
    }

    // Role bonus (Senior Associates and Floaters are ideal cross-fillers)
    if (emp.role === 'SENIOR_ASSOCIATE') {
      score += 15;
      reasons.push('Senior Associate with cross-brand proficiency');
    }

    // Availability state on dateStr
    const isFree = !busyEmployeeIds.has(emp.id);
    if (isFree) {
      score += 30;
      reasons.push('Currently unscheduled / available on this date');
    } else {
      score -= 20;
      reasons.push('Currently assigned to another shift (requires swap)');
    }

    if (score > 10) {
      scoredCandidates.push({
        employee: emp,
        score,
        reason: reasons.join('; '),
      });
    }
  }

  // Sort descending by score
  scoredCandidates.sort((a, b) => b.score - a.score);

  // Return top 3 candidates as suggestions
  for (const candidate of scoredCandidates.slice(0, 3)) {
    suggestions.push({
      type: 'ASSIGN_BACKUP',
      target_employee_id: candidate.employee.id,
      target_employee_name: candidate.employee.full_name,
      target_brand_process_id: brandProcess.id,
      description: `Assign ${candidate.employee.full_name} (${candidate.reason})`,
    });
  }

  if (suggestions.length === 0) {
    suggestions.push({
      type: 'OVERTIME_REQUEST',
      target_brand_process_id: brandProcess.id,
      description: 'Request off-duty team member or pod lead for overtime shift.',
    });
  }

  return suggestions;
}
