import React, { useState } from 'react';
import {
  BrandProcess,
  Employee,
  Pod,
  RosterAssignment,
  RosterConflict,
} from '../../types/index.js';
import { RosterCell } from '../roster/RosterCell.js';
import { Users, Filter } from 'lucide-react';

interface CompanyViewProps {
  dates: string[];
  employees: Employee[];
  pods: Pod[];
  brandProcesses: BrandProcess[];
  assignments: RosterAssignment[];
  conflicts: RosterConflict[];
  onCellClick: (emp: Employee, date: string, assignment?: RosterAssignment) => void;
}

export const CompanyView: React.FC<CompanyViewProps> = ({
  dates,
  employees,
  pods,
  brandProcesses,
  assignments,
  conflicts,
  onCellClick,
}) => {
  const [selectedPodId, setSelectedPodId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Map assignments for O(1) lookup: `${empId}_${date}`
  const assignMap = new Map<string, RosterAssignment>();
  for (const a of assignments) {
    assignMap.set(`${a.employee_id}_${a.date}`, a);
  }

  // Filter employees
  const filteredEmployees = employees.filter((emp) => {
    const matchesPod = selectedPodId === 'ALL' || emp.pod_id === selectedPodId;
    const matchesSearch =
      emp.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employee_code.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesPod && matchesSearch;
  });

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
      {/* View Header & Filters */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            Company-Wide Master Roster
          </h2>
          <p className="text-xs text-slate-500">
            Full organizational schedule across all 4 operational pods. Click any shift cell to edit or revalidate.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Pod Filter */}
          <div className="flex items-center space-x-1.5 text-xs text-slate-600">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Pod:</span>
            <select
              value={selectedPodId}
              onChange={(e) => setSelectedPodId(e.target.value)}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="ALL">All Pods ({employees.length} Staff)</option>
              {pods.map((pod) => (
                <option key={pod.id} value={pod.id}>
                  {pod.name}
                </option>
              ))}
            </select>
          </div>

          {/* Search Box */}
          <input
            type="text"
            placeholder="Search employee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3 py-1 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 w-44"
          />
        </div>
      </div>

      {/* Roster Grid */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-slate-100/90 text-slate-700 text-[11px] font-semibold border-b border-slate-200">
              <th className="sticky left-0 bg-slate-100 z-20 py-2.5 px-3 min-w-[200px] border-r border-slate-200">
                Employee & Pod
              </th>
              {dates.map((dateStr) => {
                const dayNum = parseInt(dateStr.split('-')[2], 10);
                const dayName = new Date(dateStr + 'T00:00:00Z').toLocaleDateString('en-US', {
                  weekday: 'narrow',
                  timeZone: 'UTC',
                });
                const isSun = new Date(dateStr + 'T00:00:00Z').getUTCDay() === 0;
                return (
                  <th
                    key={dateStr}
                    className={`py-2 px-1 text-center min-w-[50px] border-r border-slate-200/80 ${
                      isSun ? 'bg-amber-50 text-amber-900 font-bold' : ''
                    }`}
                  >
                    <div className="text-[10px] text-slate-400 uppercase">{dayName}</div>
                    <div className="font-bold">{dayNum}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filteredEmployees.map((emp) => {
              const pod = pods.find((p) => p.id === emp.pod_id);
              const isLead = emp.role === 'LEAD';

              return (
                <tr key={emp.id} className="hover:bg-slate-50/70 transition-colors">
                  {/* Employee Name Column (Sticky left) */}
                  <td className="sticky left-0 bg-white z-10 py-2 px-3 border-b border-r border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                          {emp.full_name}
                          {isLead && (
                            <span className="px-1.5 py-0.2 text-[9px] font-bold bg-purple-100 text-purple-700 rounded border border-purple-200">
                              LEAD
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {emp.employee_code} • {pod?.name.split(' ')[1] || 'Pod'}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Date Cells */}
                  {dates.map((dateStr) => {
                    const assign = assignMap.get(`${emp.id}_${dateStr}`);
                    return (
                      <RosterCell
                        key={dateStr}
                        employee={emp}
                        date={dateStr}
                        assignment={assign}
                        brandProcesses={brandProcesses}
                        conflicts={conflicts}
                        onClick={onCellClick}
                      />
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
