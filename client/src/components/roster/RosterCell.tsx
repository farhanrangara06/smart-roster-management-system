import React from 'react';
import { Edit2, AlertCircle } from 'lucide-react';
import { BrandProcess, Employee, RosterAssignment, RosterConflict } from '../../types/index.js';

interface RosterCellProps {
  employee: Employee;
  date: string;
  assignment?: RosterAssignment;
  brandProcesses: BrandProcess[];
  conflicts: RosterConflict[];
  onClick: (emp: Employee, date: string, assignment?: RosterAssignment) => void;
}

export const RosterCell: React.FC<RosterCellProps> = ({
  employee,
  date,
  assignment,
  brandProcesses,
  conflicts,
  onClick,
}) => {
  const status = assignment?.shift_status || 'WEEKLY_OFF';
  const isOverride = assignment?.is_manual_override;

  // Check if there is an active conflict involving this employee on this date
  const hasConflict = conflicts.some(
    (c) => c.conflict_date === date && (c.employee_id === employee.id || (assignment?.brand_process_id && c.brand_process_id === assignment.brand_process_id))
  );

  // Find brand process
  const bp = assignment?.brand_process_id
    ? brandProcesses.find((p) => p.id === assignment.brand_process_id)
    : null;

  const brandCode = bp?.brand?.code ? bp.brand.code.replace('BR-', '') : '';
  const processCode = bp?.process?.code || '';

  // Badge styling
  let badgeClasses = 'bg-slate-100 text-slate-500 border-slate-200';
  let label = 'WO';

  switch (status) {
    case 'WORKING':
      badgeClasses = 'bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold shadow-xs';
      label = brandCode ? `${brandCode} (${processCode})` : 'W';
      break;
    case 'LEAVE':
      badgeClasses = 'bg-amber-100 text-amber-900 border-amber-300 font-semibold';
      label = 'LEAVE';
      break;
    case 'COMP_OFF':
      badgeClasses = 'bg-blue-100 text-blue-900 border-blue-300 font-semibold';
      label = 'COMP';
      break;
    case 'HOLIDAY':
      badgeClasses = 'bg-sky-100 text-sky-900 border-sky-300 font-medium';
      label = 'HOLIDAY';
      break;
    case 'STANDBY':
      badgeClasses = 'bg-purple-100 text-purple-900 border-purple-300 font-medium';
      label = 'FLOAT';
      break;
    default:
      badgeClasses = 'bg-slate-100 text-slate-500 border-slate-200';
      label = 'OFF';
  }

  return (
    <td
      onClick={() => onClick(employee, date, assignment)}
      className={`p-1 text-center border-b border-r border-slate-200/80 cursor-pointer transition-colors relative hover:bg-indigo-50/60 ${
        hasConflict ? 'bg-rose-50/70' : ''
      }`}
      title={`${employee.full_name} - ${date}: ${status}${bp ? ` at ${bp.brand?.name} (${bp.process?.name})` : ''} (Click to edit shift)`}
    >
      <div
        className={`inline-flex items-center justify-center w-full min-w-[48px] py-1 px-1 rounded text-[10px] border tracking-tight leading-none ${badgeClasses}`}
      >
        <span className="truncate max-w-[65px]">{label}</span>
      </div>

      {/* Manual Override indicator dot */}
      {isOverride && (
        <span
          className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-indigo-600"
          title="Manual override applied"
        />
      )}

      {/* Conflict exclamation indicator */}
      {hasConflict && (
        <span
          className="absolute bottom-0.5 right-0.5 text-rose-600"
          title="Scheduling conflict detected"
        >
          <AlertCircle className="w-2.5 h-2.5" />
        </span>
      )}
    </td>
  );
};
