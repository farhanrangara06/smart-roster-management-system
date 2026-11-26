import React, { useState, useEffect } from 'react';
import { BrandProcess, Employee, RosterAssignment, ShiftStatus } from '../../types/index.js';
import { X, Check, AlertCircle } from 'lucide-react';

interface CellEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee | null;
  date: string;
  assignment?: RosterAssignment;
  brandProcesses: BrandProcess[];
  onSave: (payload: {
    employee_id: string;
    date: string;
    shift_status: ShiftStatus;
    brand_process_id?: string | null;
    override_reason?: string;
  }) => Promise<void>;
}

export const CellEditModal: React.FC<CellEditModalProps> = ({
  isOpen,
  onClose,
  employee,
  date,
  assignment,
  brandProcesses,
  onSave,
}) => {
  if (!isOpen || !employee) return null;

  const [shiftStatus, setShiftStatus] = useState<ShiftStatus>(
    assignment?.shift_status || 'WORKING'
  );
  const [brandProcessId, setBrandProcessId] = useState<string>(
    assignment?.brand_process_id || ''
  );
  const [overrideReason, setOverrideReason] = useState<string>(
    assignment?.override_reason || ''
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    setShiftStatus(assignment?.shift_status || 'WORKING');
    setBrandProcessId(assignment?.brand_process_id || '');
    setOverrideReason(assignment?.override_reason || '');
  }, [assignment, date, employee]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSave({
        employee_id: employee.id,
        date,
        shift_status: shiftStatus,
        brand_process_id: shiftStatus === 'WORKING' ? brandProcessId : null,
        override_reason: overrideReason || 'Manual override',
      });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="font-bold text-sm text-slate-900">Edit Shift Assignment</h3>
            <p className="text-xs text-slate-500">
              {employee.full_name} ({employee.employee_code}) • {date}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {/* Shift Status Selector */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Shift Status</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'WORKING', label: 'Working (W)' },
                { id: 'WEEKLY_OFF', label: 'Weekly Off' },
                { id: 'LEAVE', label: 'Leave' },
                { id: 'COMP_OFF', label: 'Comp-Off' },
                { id: 'HOLIDAY', label: 'Holiday' },
                { id: 'STANDBY', label: 'Standby / Float' },
              ].map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setShiftStatus(item.id as ShiftStatus)}
                  className={`py-2 px-2 rounded-lg font-medium border text-center transition-all ${
                    shiftStatus === item.id
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-700 ring-1 ring-indigo-500 font-bold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Brand Process Selection (Only when Working) */}
          {shiftStatus === 'WORKING' && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">Brand & Process</label>
              <select
                value={brandProcessId}
                onChange={(e) => setBrandProcessId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs bg-white"
              >
                <option value="">-- Select Brand & Process --</option>
                {brandProcesses.map((bp) => (
                  <option key={bp.id} value={bp.id}>
                    {bp.brand?.name} - {bp.process?.name} ({bp.process?.code})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Reason / Note */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Override Reason</label>
            <input
              type="text"
              placeholder="e.g., Requested leave swap, client surge coverage"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
            />
          </div>

          <div className="pt-2 flex items-center justify-end space-x-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 font-semibold shadow-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Revalidating...' : 'Apply & Revalidate'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
