import React, { useState } from 'react';
import {
  Brand,
  BrandProcess,
  Employee,
  RosterAssignment,
  RosterConflict,
} from '../../types/index.js';
import { Layers, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

interface BrandViewProps {
  dates: string[];
  brands: Brand[];
  brandProcesses: BrandProcess[];
  employees: Employee[];
  assignments: RosterAssignment[];
  conflicts: RosterConflict[];
  onResolveConflict?: (conflict: RosterConflict) => void;
  onCellClick: (emp: Employee, date: string, assignment?: RosterAssignment) => void;
}

export const BrandView: React.FC<BrandViewProps> = ({
  dates,
  brands,
  brandProcesses,
  employees,
  assignments,
  conflicts,
  onResolveConflict,
  onCellClick,
}) => {
  const [selectedBrandId, setSelectedBrandId] = useState<string>('ALL');

  // Filter brand processes
  const filteredBps = brandProcesses.filter((bp) => {
    if (selectedBrandId === 'ALL') return true;
    return bp.brand_id === selectedBrandId;
  });

  // Map working assignments by `${brand_process_id}_${date}` -> Employee[]
  const bpWorkingMap = new Map<string, Employee[]>();
  for (const a of assignments) {
    if (a.shift_status === 'WORKING' && a.brand_process_id) {
      const key = `${a.brand_process_id}_${a.date}`;
      const emp = employees.find((e) => e.id === a.employee_id);
      if (emp) {
        if (!bpWorkingMap.has(key)) bpWorkingMap.set(key, []);
        bpWorkingMap.get(key)!.push(emp);
      }
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
      {/* Header and Filter */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            Brand Operational Coverage & SLA Health
          </h2>
          <p className="text-xs text-slate-500">
            Audit daily staffing levels vs client SLA operating rules. Red indicators highlight zero-coverage vulnerabilities.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <span className="text-slate-600 font-medium">Filter Brand:</span>
          <select
            value={selectedBrandId}
            onChange={(e) => setSelectedBrandId(e.target.value)}
            className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="ALL">All 15 D2C Brands</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.tier_or_sla})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Brand Grid */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-slate-100 text-slate-700 text-[11px] font-semibold border-b border-slate-200">
              <th className="sticky left-0 bg-slate-100 z-20 py-2.5 px-3 min-w-[240px] border-r border-slate-200">
                Brand & Process
              </th>
              <th className="py-2 px-2 text-center text-[10px] min-w-[80px] border-r border-slate-200 text-slate-500">
                Operating Rule
              </th>
              {dates.map((dateStr) => {
                const dayNum = parseInt(dateStr.split('-')[2], 10);
                const isSun = new Date(dateStr + 'T00:00:00Z').getUTCDay() === 0;
                return (
                  <th
                    key={dateStr}
                    className={`py-2 px-1 text-center min-w-[55px] border-r border-slate-200/80 ${
                      isSun ? 'bg-amber-50 text-amber-900 font-bold' : ''
                    }`}
                  >
                    <div className="font-bold">{dayNum}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filteredBps.map((bp) => {
              const brand = bp.brand;
              const proc = bp.process;
              const cal = bp.operating_calendar;
              const req = bp.required_headcount_per_day || 1;
              const calType = cal?.calendar_type || 'BUSINESS_DAYS_ONLY';

              // Single-resource badge
              const isSingleResource = (bp.assignments || []).filter((a) => a.is_primary).length === 1;

              return (
                <tr key={bp.id} className="hover:bg-slate-50/70 transition-colors border-b border-slate-200">
                  {/* Brand & Process Title */}
                  <td className="sticky left-0 bg-white z-10 py-2 px-3 border-r border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                          {brand?.name}
                          <span className="px-1.5 py-0.2 text-[9px] font-bold bg-indigo-50 text-indigo-700 rounded border border-indigo-200">
                            {proc?.code}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
                          <span>Req: {req}/day</span>
                          {isSingleResource && (
                            <span className="text-amber-700 font-medium">Single-Resource</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Calendar Rule Badge */}
                  <td className="py-2 px-2 text-center border-r border-slate-200 text-[10px]">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                        calType === 'CONTINUOUS_365'
                          ? 'bg-purple-100 text-purple-800 border border-purple-200'
                          : calType === 'EXCLUDE_PUBLIC_HOLIDAYS'
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {calType === 'CONTINUOUS_365'
                        ? '365 Days'
                        : calType === 'EXCLUDE_PUBLIC_HOLIDAYS'
                        ? 'Daily (No H)'
                        : 'Business'}
                    </span>
                  </td>

                  {/* Daily Coverage Status */}
                  {dates.map((dateStr) => {
                    const key = `${bp.id}_${dateStr}`;
                    const workingEmps = bpWorkingMap.get(key) || [];
                    const count = workingEmps.length;

                    // Check if this date has a GAP_ZERO_COVERAGE conflict for this brand process
                    const gapConflict = conflicts.find(
                      (c) =>
                        c.conflict_date === dateStr &&
                        c.brand_process_id === bp.id &&
                        c.conflict_type === 'GAP_ZERO_COVERAGE'
                    );

                    // Check if operating
                    const isSunday = new Date(dateStr + 'T00:00:00Z').getUTCDay() === 0;
                    const isClosed =
                      calType === 'BUSINESS_DAYS_ONLY' && isSunday && !cal?.operates_on_sunday;

                    if (isClosed) {
                      return (
                        <td
                          key={dateStr}
                          className="py-1 px-1 text-center border-r border-slate-200/80 bg-slate-50/70 text-[9px] text-slate-400"
                        >
                          OFF
                        </td>
                      );
                    }

                    if (gapConflict) {
                      return (
                        <td
                          key={dateStr}
                          onClick={() => onResolveConflict && onResolveConflict(gapConflict)}
                          className="py-1 px-1 text-center border-r border-slate-200/80 bg-rose-50 cursor-pointer hover:bg-rose-100 transition-colors"
                          title={`Zero coverage deficit! Click to view suggested backup resources.`}
                        >
                          <div className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-rose-600 text-white font-bold text-[9px] animate-pulse shadow-xs">
                            GAP 0/{req}
                          </div>
                        </td>
                      );
                    }

                    if (count >= req) {
                      return (
                        <td
                          key={dateStr}
                          className="py-1 px-1 text-center border-r border-slate-200/80 bg-emerald-50/30"
                          title={`Covered by: ${workingEmps.map((e) => e.full_name).join(', ')}`}
                        >
                          <div className="inline-flex items-center justify-center px-1 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-[9px] border border-emerald-200 truncate max-w-[50px]">
                            {workingEmps[0]?.full_name.split(' ')[0]}
                          </div>
                        </td>
                      );
                    }

                    // Otherwise, count is 0 on a non-flagged day
                    return (
                      <td
                        key={dateStr}
                        className="py-1 px-1 text-center border-r border-slate-200/80 text-[9px] text-slate-400"
                      >
                        -
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
