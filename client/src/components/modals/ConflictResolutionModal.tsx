import React, { useState } from 'react';
import {
  BrandProcess,
  Employee,
  ResolutionSuggestion,
  RosterConflict,
} from '../../types/index.js';
import {
  X,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  UserPlus,
  ArrowRight,
  Filter,
} from 'lucide-react';

interface ConflictResolutionModalProps {
  isOpen: boolean;
  onClose: () => void;
  conflicts: RosterConflict[];
  employees: Employee[];
  brandProcesses: BrandProcess[];
  onApplyResolution: (
    conflictId: string,
    suggestion: ResolutionSuggestion,
    conflictDate: string
  ) => Promise<void>;
}

export const ConflictResolutionModal: React.FC<ConflictResolutionModalProps> = ({
  isOpen,
  onClose,
  conflicts,
  employees,
  brandProcesses,
  onApplyResolution,
}) => {
  if (!isOpen) return null;

  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const filteredConflicts = conflicts.filter((c) => {
    if (filterSeverity === 'ALL') return true;
    return c.severity === filterSeverity;
  });

  const criticalCount = conflicts.filter((c) => c.severity === 'CRITICAL_HARD_STOP').length;
  const warningCount = conflicts.filter((c) => c.severity === 'WARNING_SOFT_CONSTRAINT').length;

  const handleResolve = async (
    conflict: RosterConflict,
    suggestion: ResolutionSuggestion
  ) => {
    setResolvingId(conflict.id);
    try {
      await onApplyResolution(conflict.id, suggestion, conflict.conflict_date);
    } catch (err) {
      console.error('Resolution failed:', err);
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/40 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white rounded-none sm:rounded-2xl shadow-2xl border border-slate-200 h-full sm:h-[90vh] max-w-2xl w-full flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Conflict Detection & Automated Resolution Engine
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Identifies coverage deficits, rule breaches, and offers 1-click backup recommendations.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter bar */}
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between bg-white text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-slate-600">Severity:</span>
            <button
              onClick={() => setFilterSeverity('ALL')}
              className={`px-2.5 py-1 rounded-md font-medium ${
                filterSeverity === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All ({conflicts.length})
            </button>
            <button
              onClick={() => setFilterSeverity('CRITICAL_HARD_STOP')}
              className={`px-2.5 py-1 rounded-md font-medium ${
                filterSeverity === 'CRITICAL_HARD_STOP'
                  ? 'bg-rose-600 text-white'
                  : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              Critical Hard Stops ({criticalCount})
            </button>
            <button
              onClick={() => setFilterSeverity('WARNING_SOFT_CONSTRAINT')}
              className={`px-2.5 py-1 rounded-md font-medium ${
                filterSeverity === 'WARNING_SOFT_CONSTRAINT'
                  ? 'bg-amber-600 text-white'
                  : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
              }`}
            >
              Labor Warnings ({warningCount})
            </button>
          </div>
        </div>

        {/* Conflict list */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {filteredConflicts.length === 0 ? (
            <div className="text-center py-16">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
              <h4 className="font-bold text-sm text-slate-800">All Constraints Satisfied</h4>
              <p className="text-xs text-slate-500 mt-1">
                Zero active coverage gaps or rule violations detected for this month.
              </p>
            </div>
          ) : (
            filteredConflicts.map((conflict) => {
              const bp = conflict.brand_process_id
                ? brandProcesses.find((p) => p.id === conflict.brand_process_id)
                : null;
              const emp = conflict.employee_id
                ? employees.find((e) => e.id === conflict.employee_id)
                : null;
              const isCritical = conflict.severity === 'CRITICAL_HARD_STOP';

              return (
                <div
                  key={conflict.id}
                  className={`p-4 rounded-xl border transition-all text-xs ${
                    isCritical
                      ? 'bg-rose-50/40 border-rose-200'
                      : 'bg-amber-50/40 border-amber-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start space-x-2.5">
                      <div className="mt-0.5">
                        {isCritical ? (
                          <AlertCircle className="w-4 h-4 text-rose-600" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isCritical
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {conflict.conflict_type.replace(/_/g, ' ')}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {conflict.conflict_date}
                          </span>
                          {bp && (
                            <span className="text-slate-500 font-medium">
                              • {bp.brand?.name} ({bp.process?.code})
                            </span>
                          )}
                          {emp && (
                            <span className="text-slate-500 font-medium">
                              • {emp.full_name}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-700 mt-1 font-medium">{conflict.message}</p>
                      </div>
                    </div>
                  </div>

                  {/* Automated Resolution Suggestions */}
                  {conflict.resolution_suggestions && conflict.resolution_suggestions.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-200/70 space-y-2">
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                        Recommended Resolution:
                      </span>
                      {conflict.resolution_suggestions.map((sug, idx) => {
                        const isResolving = resolvingId === conflict.id;

                        return (
                          <div
                            key={idx}
                            className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center justify-between gap-3 shadow-2xs"
                          >
                            <div className="text-[11px] text-slate-700">
                              <span className="font-semibold text-indigo-700 mr-1.5">
                                [Action]
                              </span>
                              {sug.description}
                            </div>

                            {sug.type === 'ASSIGN_BACKUP' && sug.target_employee_id && (
                              <button
                                onClick={() => handleResolve(conflict, sug)}
                                disabled={isResolving}
                                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 text-[11px] font-semibold flex items-center gap-1 shrink-0 transition-all shadow-xs disabled:opacity-50"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>{isResolving ? 'Applying...' : 'Apply Backup'}</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
