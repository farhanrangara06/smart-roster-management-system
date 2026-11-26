import React, { useState } from 'react';
import {
  BrandProcess,
  Employee,
  Pod,
  RosterAssignment,
  RosterConflict,
} from '../../types/index.js';
import { User, Calendar, Briefcase, Clock, ShieldCheck, AlertCircle } from 'lucide-react';

interface EmployeeViewProps {
  dates: string[];
  employees: Employee[];
  pods: Pod[];
  brandProcesses: BrandProcess[];
  assignments: RosterAssignment[];
  conflicts: RosterConflict[];
  onCellClick: (emp: Employee, date: string, assignment?: RosterAssignment) => void;
}

export const EmployeeView: React.FC<EmployeeViewProps> = ({
  dates,
  employees,
  pods,
  brandProcesses,
  assignments,
  conflicts,
  onCellClick,
}) => {
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(employees[0]?.id || '');

  const currentEmp = employees.find((e) => e.id === selectedEmployeeId) || employees[0];
  const pod = pods.find((p) => p.id === currentEmp?.pod_id);

  // Employee assignments for the month
  const empAssignments = assignments.filter((a) => a.employee_id === currentEmp?.id);
  const workingCount = empAssignments.filter((a) => a.shift_status === 'WORKING').length;
  const offCount = empAssignments.filter((a) => a.shift_status === 'WEEKLY_OFF').length;
  const leaveCount = empAssignments.filter((a) => a.shift_status === 'LEAVE').length;
  const compOffCount = empAssignments.filter((a) => a.shift_status === 'COMP_OFF').length;
  const holidayCount = empAssignments.filter((a) => a.shift_status === 'HOLIDAY').length;

  // Primary brand assignments
  const primaryBps = brandProcesses.filter((bp) =>
    (bp.assignments || []).some((a) => a.employee_id === currentEmp?.id && a.is_primary)
  );
  const backupBps = brandProcesses.filter((bp) =>
    (bp.assignments || []).some((a) => a.employee_id === currentEmp?.id && a.allocation_role === 'FLOATING_BACKUP')
  );

  return (
    <div className="space-y-4">
      {/* Employee Selector Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 font-bold">
            {currentEmp?.full_name.charAt(0)}
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">{currentEmp?.full_name}</h3>
            <p className="text-xs text-slate-500">
              {currentEmp?.employee_code} • {pod?.name} • {currentEmp?.role.replace('_', ' ')}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <span className="text-slate-600 font-medium">Select Employee:</span>
          <select
            value={selectedEmployeeId}
            onChange={(e) => setSelectedEmployeeId(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 min-w-[220px]"
          >
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.full_name} ({emp.employee_code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Metrics & Profile Card */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Days Scheduled
          </span>
          <div className="text-xl font-bold text-emerald-600 mt-1">{workingCount}</div>
          <span className="text-[10px] text-slate-400">Target: ~22 days</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Weekly Offs
          </span>
          <div className="text-xl font-bold text-slate-700 mt-1">{offCount}</div>
          <span className="text-[10px] text-slate-400">Quota: {currentEmp?.weekly_off_quota}/week</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Leaves Approved
          </span>
          <div className="text-xl font-bold text-amber-600 mt-1">{leaveCount}</div>
          <span className="text-[10px] text-slate-400">Planned absence</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Compensatory Offs
          </span>
          <div className="text-xl font-bold text-blue-600 mt-1">{compOffCount}</div>
          <span className="text-[10px] text-slate-400">Earned credit</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            Public Holidays
          </span>
          <div className="text-xl font-bold text-sky-600 mt-1">{holidayCount}</div>
          <span className="text-[10px] text-slate-400">Gazetted days</span>
        </div>
      </div>

      {/* Account Allocations */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap gap-4 text-xs">
        <div>
          <span className="text-slate-500 block mb-1">Primary Dedicated Brands:</span>
          <div className="flex flex-wrap gap-1.5">
            {primaryBps.length > 0 ? (
              primaryBps.map((bp) => (
                <span
                  key={bp.id}
                  className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200"
                >
                  {bp.brand?.name} ({bp.process?.code})
                </span>
              ))
            ) : (
              <span className="text-slate-400 italic">No primary dedicated brand (Floating Resource)</span>
            )}
          </div>
        </div>

        {backupBps.length > 0 && (
          <div>
            <span className="text-slate-500 block mb-1">Trained Backup For:</span>
            <div className="flex flex-wrap gap-1.5">
              {backupBps.map((bp) => (
                <span
                  key={bp.id}
                  className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-medium border border-purple-200"
                >
                  {bp.brand?.name} ({bp.process?.code})
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Day-by-Day Monthly Schedule Card Grid */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <h4 className="text-xs font-bold text-slate-900 mb-3 flex items-center gap-1.5">
          <Calendar className="w-4 h-4 text-indigo-600" />
          Monthly Agenda & Shift Details (Click any day to change)
        </h4>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 gap-2">
          {dates.map((dateStr) => {
            const assign = empAssignments.find((a) => a.date === dateStr);
            const status = assign?.shift_status || 'WEEKLY_OFF';
            const dayNum = parseInt(dateStr.split('-')[2], 10);
            const dayName = new Date(dateStr + 'T00:00:00Z').toLocaleDateString('en-US', {
              weekday: 'short',
              timeZone: 'UTC',
            });
            const isSun = new Date(dateStr + 'T00:00:00Z').getUTCDay() === 0;

            const bp = assign?.brand_process_id
              ? brandProcesses.find((p) => p.id === assign.brand_process_id)
              : null;

            let cardBorder = 'border-slate-200 bg-slate-50/50';
            if (status === 'WORKING') cardBorder = 'border-emerald-300 bg-emerald-50/40 text-emerald-900';
            if (status === 'LEAVE') cardBorder = 'border-amber-300 bg-amber-50/60 text-amber-900';
            if (status === 'COMP_OFF') cardBorder = 'border-blue-300 bg-blue-50/60 text-blue-900';
            if (status === 'HOLIDAY') cardBorder = 'border-sky-300 bg-sky-50/60 text-sky-900';

            return (
              <div
                key={dateStr}
                onClick={() => onCellClick(currentEmp, dateStr, assign)}
                className={`p-2 rounded-lg border cursor-pointer hover:shadow-xs hover:border-indigo-400 transition-all text-xs ${cardBorder}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`font-bold ${isSun ? 'text-amber-700' : 'text-slate-700'}`}>
                    {dayNum} {dayName}
                  </span>
                  <span className="text-[10px] font-semibold">{status}</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-1 truncate">
                  {bp ? `${bp.brand?.name} (${bp.process?.code})` : status === 'WORKING' ? 'Assigned' : 'Off duty'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
