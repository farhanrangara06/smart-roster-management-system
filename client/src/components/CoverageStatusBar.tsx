import React from 'react';
import { ShieldCheck, AlertCircle, Users, Activity } from 'lucide-react';
import { Roster, RosterAssignment, RosterConflict } from '../types/index.js';

interface CoverageStatusBarProps {
  roster: Roster | null;
  assignments: RosterAssignment[];
  conflicts: RosterConflict[];
  employeeCount: number;
  brandCount: number;
}

export const CoverageStatusBar: React.FC<CoverageStatusBarProps> = ({
  roster,
  assignments,
  conflicts,
  employeeCount,
  brandCount,
}) => {
  const workingCount = assignments.filter((a) => a.shift_status === 'WORKING').length;
  const offCount = assignments.filter((a) => a.shift_status === 'WEEKLY_OFF').length;
  const leaveCount = assignments.filter((a) => a.shift_status === 'LEAVE').length;
  const holidayCount = assignments.filter((a) => a.shift_status === 'HOLIDAY').length;

  const criticalCount = conflicts.filter((c) => c.severity === 'CRITICAL_HARD_STOP').length;
  const warningCount = conflicts.filter((c) => c.severity === 'WARNING_SOFT_CONSTRAINT').length;

  return (
    <div className="bg-white border-b border-slate-200 py-3 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1700px] mx-auto flex flex-wrap items-center justify-between gap-4">
        {/* KPI metrics */}
        <div className="flex items-center space-x-6 text-xs text-slate-600">
          <div className="flex items-center space-x-2">
            <Users className="w-4 h-4 text-indigo-500" />
            <span>
              <strong className="text-slate-900 font-semibold">{employeeCount}</strong> Employees
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-violet-500" />
            <span>
              <strong className="text-slate-900 font-semibold">{brandCount}</strong> D2C Brands (80% Single-Resource)
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            <span>
              Working: <strong className="text-slate-900">{workingCount}</strong>
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
            <span>
              Offs: <strong className="text-slate-900">{offCount}</strong>
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            <span>
              Leaves: <strong className="text-slate-900">{leaveCount}</strong>
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
            <span>
              Holidays: <strong className="text-slate-900">{holidayCount}</strong>
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center space-x-3 text-[11px] font-medium text-slate-500">
          <span className="text-slate-400 uppercase tracking-wider text-[10px]">Legend:</span>
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold border border-emerald-200">
            W Working
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300">
            WO Weekly Off
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold border border-amber-300">
            L Leave
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold border border-blue-300">
            CO Comp-Off
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-semibold border border-sky-300">
            H Holiday
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-200">
            S Standby
          </span>
        </div>
      </div>
    </div>
  );
};
