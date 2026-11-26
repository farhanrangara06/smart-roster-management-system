import React, { useEffect, useState } from 'react';
import {
  Brand,
  BrandProcess,
  Employee,
  OrganizationMeta,
  Pod,
  Process,
  ResolutionSuggestion,
  Roster,
  RosterAssignment,
  RosterConflict,
  RosterViewMode,
  ShiftStatus,
} from './types/index.js';
import {
  fetchMeta,
  fetchRosterDetails,
  fetchRosters,
  generateRosterApi,
  overrideShiftApi,
  publishRosterApi,
  resolveConflictApi,
} from './api/client.js';
import { Navbar } from './components/Navbar.js';
import { CoverageStatusBar } from './components/CoverageStatusBar.js';
import { CompanyView } from './components/views/CompanyView.js';
import { PodView } from './components/views/PodView.js';
import { BrandView } from './components/views/BrandView.js';
import { ProcessView } from './components/views/ProcessView.js';
import { EmployeeView } from './components/views/EmployeeView.js';
import { CellEditModal } from './components/modals/CellEditModal.js';
import { ConflictResolutionModal } from './components/modals/ConflictResolutionModal.js';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';

export const App: React.FC = () => {
  const [meta, setMeta] = useState<OrganizationMeta | null>(null);
  const [currentRoster, setCurrentRoster] = useState<Roster | null>(null);
  const [assignments, setAssignments] = useState<RosterAssignment[]>([]);
  const [conflicts, setConflicts] = useState<RosterConflict[]>([]);
  const [dates, setDates] = useState<string[]>([]);
  const [activeView, setActiveView] = useState<RosterViewMode>('company');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals state
  const [isConflictModalOpen, setIsConflictModalOpen] = useState<boolean>(false);
  const [editModalState, setEditModalState] = useState<{
    isOpen: boolean;
    employee: Employee | null;
    date: string;
    assignment?: RosterAssignment;
  }>({
    isOpen: false,
    employee: null,
    date: '',
  });

  // Toast banner
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  // 1. Initial Load: Metadata and Existing Rosters
  useEffect(() => {
    async function init() {
      try {
        setIsLoading(true);
        const [metaData, rostersData] = await Promise.all([fetchMeta(), fetchRosters()]);
        setMeta(metaData);

        // Generate date array for November 2026 (or current roster month)
        const year = 2026;
        const month = 11;
        const daysInMonth = 30;
        const dateList: string[] = [];
        for (let d = 1; d <= daysInMonth; d++) {
          dateList.push(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
        }
        setDates(dateList);

        if (rostersData && rostersData.length > 0) {
          const latestRoster = rostersData[0];
          const details = await fetchRosterDetails(latestRoster.id);
          setCurrentRoster(details.roster);
          setAssignments(details.assignments);
          setConflicts(details.conflicts);
        } else {
          // If no roster exists yet, auto-trigger generation
          await handleGenerateRoster();
        }
      } catch (err: any) {
        console.error('Initialization error:', err);
        showToast(err.message || 'Failed to initialize app', 'error');
      } finally {
        setIsLoading(false);
      }
    }
    init();
  }, []);

  // 2. Generator Action
  const handleGenerateRoster = async () => {
    setIsGenerating(true);
    try {
      const res = await generateRosterApi(2026, 11, 'November 2026 Master Roster');
      setCurrentRoster(res.roster);
      setAssignments(res.assignments);
      setConflicts(res.conflicts);
      showToast(
        `Generated ${res.stats?.totalShifts} shifts across 32 employees! Found ${res.stats?.criticalCount} critical gaps.`,
        res.stats?.criticalCount > 0 ? 'error' : 'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Generation failed', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  // 3. Shift Cell Edit & Revalidate
  const handleOpenCellEdit = (
    employee: Employee,
    date: string,
    assignment?: RosterAssignment
  ) => {
    setEditModalState({
      isOpen: true,
      employee,
      date,
      assignment,
    });
  };

  const handleSaveShiftOverride = async (payload: {
    employee_id: string;
    date: string;
    shift_status: ShiftStatus;
    brand_process_id?: string | null;
    override_reason?: string;
  }) => {
    if (!currentRoster) return;

    try {
      const res = await overrideShiftApi(currentRoster.id, payload);
      setConflicts(res.conflicts);

      // Optimistically update local assignments list
      setAssignments((prev) => {
        const index = prev.findIndex(
          (a) => a.employee_id === payload.employee_id && a.date === payload.date
        );
        const updatedItem: RosterAssignment = {
          roster_id: currentRoster.id,
          employee_id: payload.employee_id,
          date: payload.date,
          shift_status: payload.shift_status,
          brand_process_id: payload.brand_process_id || null,
          is_manual_override: true,
          override_reason: payload.override_reason,
        };

        if (index >= 0) {
          const next = [...prev];
          next[index] = updatedItem;
          return next;
        } else {
          return [...prev, updatedItem];
        }
      });

      showToast(
        `Shift override applied! Revalidation complete: ${res.conflicts.length} active conflicts.`,
        res.conflicts.length === 0 ? 'success' : 'info'
      );
    } catch (err: any) {
      showToast(err.message || 'Override failed', 'error');
      throw err;
    }
  };

  // 4. One-Click Conflict Resolution (e.g. Assign Backup)
  const handleApplyResolution = async (
    conflictId: string,
    suggestion: ResolutionSuggestion,
    conflictDate: string
  ) => {
    if (!currentRoster || !suggestion.target_employee_id || !suggestion.target_brand_process_id) return;

    try {
      const res = await resolveConflictApi(currentRoster.id, conflictId, {
        target_employee_id: suggestion.target_employee_id,
        brand_process_id: suggestion.target_brand_process_id,
        date: conflictDate,
      });

      // Refresh roster details
      const details = await fetchRosterDetails(currentRoster.id);
      setCurrentRoster(details.roster);
      setAssignments(details.assignments);
      setConflicts(details.conflicts);

      showToast(
        `Backup assigned successfully! Roster revalidated (${details.conflicts.length} remaining conflicts).`,
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Resolution failed', 'error');
    }
  };

  // 5. Publish Roster
  const handlePublishRoster = async () => {
    if (!currentRoster) return;
    try {
      const updated = await publishRosterApi(currentRoster.id);
      setCurrentRoster(updated);
      showToast('Roster published! Schedules locked for operational execution.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Publishing failed', 'error');
    }
  };

  if (isLoading || !meta) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
        <h2 className="text-base font-bold text-slate-800">Initializing Smart Roster System...</h2>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          Connecting to Supabase PostgreSQL and loading organization structures.
        </p>
      </div>
    );
  }

  const criticalConflicts = conflicts.filter((c) => c.severity === 'CRITICAL_HARD_STOP');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div
            className={`px-4 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center space-x-2.5 ${
              toast.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-700'
                : toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-700'
                : 'bg-slate-900 text-white border-slate-950'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4" />
            ) : (
              <Info className="w-4 h-4" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Top Navbar */}
      <Navbar
        currentRoster={currentRoster}
        activeView={activeView}
        onViewChange={setActiveView}
        conflictCount={conflicts.length}
        criticalConflictCount={criticalConflicts.length}
        onOpenConflicts={() => setIsConflictModalOpen(true)}
        onGenerate={handleGenerateRoster}
        onPublish={handlePublishRoster}
        isGenerating={isGenerating}
      />

      {/* Coverage Status Bar */}
      <CoverageStatusBar
        roster={currentRoster}
        assignments={assignments}
        conflicts={conflicts}
        employeeCount={meta.employees.length}
        brandCount={meta.brands.length}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1700px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5">
        {activeView === 'company' && (
          <CompanyView
            dates={dates}
            employees={meta.employees}
            pods={meta.pods}
            brandProcesses={meta.brandProcesses}
            assignments={assignments}
            conflicts={conflicts}
            onCellClick={handleOpenCellEdit}
          />
        )}

        {activeView === 'pod' && (
          <PodView
            dates={dates}
            employees={meta.employees}
            pods={meta.pods}
            brandProcesses={meta.brandProcesses}
            assignments={assignments}
            conflicts={conflicts}
            onCellClick={handleOpenCellEdit}
          />
        )}

        {activeView === 'brand' && (
          <BrandView
            dates={dates}
            brands={meta.brands}
            brandProcesses={meta.brandProcesses}
            employees={meta.employees}
            assignments={assignments}
            conflicts={conflicts}
            onResolveConflict={(conflict) => {
              setIsConflictModalOpen(true);
            }}
            onCellClick={handleOpenCellEdit}
          />
        )}

        {activeView === 'process' && (
          <ProcessView
            dates={dates}
            processes={meta.processes}
            brandProcesses={meta.brandProcesses}
            employees={meta.employees}
            assignments={assignments}
            conflicts={conflicts}
            onCellClick={handleOpenCellEdit}
          />
        )}

        {activeView === 'employee' && (
          <EmployeeView
            dates={dates}
            employees={meta.employees}
            pods={meta.pods}
            brandProcesses={meta.brandProcesses}
            assignments={assignments}
            conflicts={conflicts}
            onCellClick={handleOpenCellEdit}
          />
        )}
      </main>

      {/* Manual Shift Edit Modal */}
      <CellEditModal
        isOpen={editModalState.isOpen}
        onClose={() => setEditModalState((prev) => ({ ...prev, isOpen: false }))}
        employee={editModalState.employee}
        date={editModalState.date}
        assignment={editModalState.assignment}
        brandProcesses={meta.brandProcesses}
        onSave={handleSaveShiftOverride}
      />

      {/* Conflict Resolution Drawer Modal */}
      <ConflictResolutionModal
        isOpen={isConflictModalOpen}
        onClose={() => setIsConflictModalOpen(false)}
        conflicts={conflicts}
        employees={meta.employees}
        brandProcesses={meta.brandProcesses}
        onApplyResolution={handleApplyResolution}
      />
    </div>
  );
};
