import React, { useState } from 'react';
import {
  BrandProcess,
  Employee,
  Process,
  RosterAssignment,
  RosterConflict,
} from '../../types/index.js';
import { RosterCell } from '../roster/RosterCell.js';
import { Sliders, Headphones, ShoppingCart, Truck, HeartHandshake } from 'lucide-react';

interface ProcessViewProps {
  dates: string[];
  processes: Process[];
  brandProcesses: BrandProcess[];
  employees: Employee[];
  assignments: RosterAssignment[];
  conflicts: RosterConflict[];
  onCellClick: (emp: Employee, date: string, assignment?: RosterAssignment) => void;
}

export const ProcessView: React.FC<ProcessViewProps> = ({
  dates,
  processes,
  brandProcesses,
  employees,
  assignments,
  conflicts,
  onCellClick,
}) => {
  const [selectedProcessId, setSelectedProcessId] = useState<string>(processes[0]?.id || '');

  const assignMap = new Map<string, RosterAssignment>();
  for (const a of assignments) {
    assignMap.set(`${a.employee_id}_${a.date}`, a);
  }

  const activeProcess = processes.find((p) => p.id === selectedProcessId) || processes[0];

  // Find all brandProcesses associated with this process
  const relevantBps = brandProcesses.filter((bp) => bp.process_id === activeProcess?.id);
  const relevantBpIds = new Set(relevantBps.map((bp) => bp.id));

  // Find employees assigned to these brandProcesses
  const processEmployeeIds = new Set<string>();
  for (const bp of relevantBps) {
    for (const a of bp.assignments || []) {
      processEmployeeIds.add(a.employee_id);
    }
  }

  // Also include any employee who has an active shift on one of these brand processes
  for (const a of assignments) {
    if (a.brand_process_id && relevantBpIds.has(a.brand_process_id)) {
      processEmployeeIds.add(a.employee_id);
    }
  }

  const relevantEmployees = employees.filter((e) => processEmployeeIds.has(e.id));

  const getProcessIcon = (code: string) => {
    switch (code) {
      case 'CS':
        return Headphones;
      case 'ACC':
        return ShoppingCart;
      case 'NDR':
        return Truck;
      case 'RET':
        return HeartHandshake;
      default:
        return Sliders;
    }
  };

  return (
    <div className="space-y-4">
      {/* Process Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {processes.map((proc) => {
          const Icon = getProcessIcon(proc.code);
          const isSelected = proc.id === selectedProcessId;
          const procBps = brandProcesses.filter((bp) => bp.process_id === proc.id);

          return (
            <div
              key={proc.id}
              onClick={() => setSelectedProcessId(proc.id)}
              className={`p-3 rounded-xl border cursor-pointer transition-all ${
                isSelected
                  ? 'bg-indigo-50/70 border-indigo-400 shadow-sm ring-1 ring-indigo-400'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center space-x-2">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-slate-900">{proc.name}</h4>
                  <p className="text-[10px] text-slate-500">{procBps.length} Brands Servicing</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Grid */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-600" />
              {activeProcess?.name} Operations Schedule
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeProcess?.description} • {relevantEmployees.length} Dedicated & Cross-Trained Associates
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-100 text-slate-700 text-[11px] font-semibold border-b border-slate-200">
                <th className="sticky left-0 bg-slate-100 z-20 py-2.5 px-3 min-w-[200px] border-r border-slate-200">
                  Process Associate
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
              {relevantEmployees.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="sticky left-0 bg-white z-10 py-2 px-3 border-b border-r border-slate-200 shadow-xs">
                    <div className="font-semibold text-xs text-slate-900">{emp.full_name}</div>
                    <div className="text-[10px] text-slate-400">
                      {emp.employee_code} • {emp.role.replace('_', ' ')}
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
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
