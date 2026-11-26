import React, { useState } from 'react';
import {
  BrandProcess,
  Employee,
  Pod,
  RosterAssignment,
  RosterConflict,
} from '../../types/index.js';
import { RosterCell } from '../roster/RosterCell.js';
import { Shield, Users, UserCheck } from 'lucide-react';

interface PodViewProps {
  dates: string[];
  employees: Employee[];
  pods: Pod[];
  brandProcesses: BrandProcess[];
  assignments: RosterAssignment[];
  conflicts: RosterConflict[];
  onCellClick: (emp: Employee, date: string, assignment?: RosterAssignment) => void;
}

export const PodView: React.FC<PodViewProps> = ({
  dates,
  employees,
  pods,
  brandProcesses,
  assignments,
  conflicts,
  onCellClick,
}) => {
  const [activePodId, setActivePodId] = useState<string>(pods[0]?.id || '');

  const assignMap = new Map<string, RosterAssignment>();
  for (const a of assignments) {
    assignMap.set(`${a.employee_id}_${a.date}`, a);
  }

  const selectedPod = pods.find((p) => p.id === activePodId) || pods[0];
  const podEmployees = employees.filter((e) => e.pod_id === selectedPod?.id);
  const podLead = employees.find((e) => e.id === selectedPod?.lead_employee_id);

  // Pod stats
  const podAssignments = assignments.filter((a) =>
    podEmployees.some((e) => e.id === a.employee_id)
  );
  const totalWorking = podAssignments.filter((a) => a.shift_status === 'WORKING').length;
  const totalLeaves = podAssignments.filter((a) => a.shift_status === 'LEAVE').length;

  return (
    <div className="space-y-4">
      {/* Pod Selection Header Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {pods.map((pod) => {
          const lead = employees.find((e) => e.id === pod.lead_employee_id);
          const members = employees.filter((e) => e.pod_id === pod.id);
          const isSelected = pod.id === selectedPod?.id;

          return (
            <div
              key={pod.id}
              onClick={() => setActivePodId(pod.id)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${
                isSelected
                  ? 'bg-indigo-50/70 border-indigo-400 shadow-sm ring-1 ring-indigo-400'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-slate-900">{pod.name.split('(')[0]}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                  {members.length} Members
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 truncate">
                Lead: <strong className="text-slate-700">{lead?.full_name || 'Unassigned'}</strong>
              </p>
            </div>
          );
        })}
      </div>

      {/* Pod Details & Grid */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Shield className="w-4 h-4 text-indigo-600" />
              {selectedPod?.name}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Supervised by Pod Lead: <strong>{podLead?.full_name}</strong> • {selectedPod?.description}
            </p>
          </div>

          <div className="flex items-center space-x-4 text-xs">
            <span className="text-slate-600">
              On-Duty Shifts: <strong className="text-emerald-700">{totalWorking}</strong>
            </span>
            <span className="text-slate-600">
              Active Leaves: <strong className="text-amber-700">{totalLeaves}</strong>
            </span>
          </div>
        </div>

        {/* Grid Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-100 text-slate-700 text-[11px] font-semibold border-b border-slate-200">
                <th className="sticky left-0 bg-slate-100 z-20 py-2.5 px-3 min-w-[200px] border-r border-slate-200">
                  Pod Member
                </th>
                {dates.map((dateStr) => {
                  const dayNum = parseInt(dateStr.split('-')[2], 10);
                  const isSun = new Date(dateStr + 'T00:00:00Z').getUTCDay() === 0;
                  return (
                    <th
                      key={dateStr}
                      className={`py-2 px-1 text-center min-w-[50px] border-r border-slate-200/80 ${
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
              {podEmployees.map((emp) => {
                const isLead = emp.id === selectedPod?.lead_employee_id;
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="sticky left-0 bg-white z-10 py-2 px-3 border-b border-r border-slate-200 shadow-xs">
                      <div className="font-semibold text-xs text-slate-900 flex items-center gap-1.5">
                        {emp.full_name}
                        {isLead && (
                          <span className="px-1.5 py-0.2 text-[9px] font-bold bg-purple-100 text-purple-700 rounded border border-purple-200">
                            LEAD
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {emp.role.replace('_', ' ')} • Offs: {emp.weekly_off_quota}/wk
                      </div>
                    </td>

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
    </div>
  );
};
