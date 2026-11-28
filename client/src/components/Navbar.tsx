import React from 'react';
import {
  Calendar,
  AlertTriangle,
  Sparkles,
  CheckCircle,
  Building2,
  Users,
  Layers,
  Sliders,
  User,
  Share2,
} from 'lucide-react';
import { Roster, RosterViewMode } from '../types/index.js';

interface NavbarProps {
  currentRoster: Roster | null;
  activeView: RosterViewMode;
  onViewChange: (view: RosterViewMode) => void;
  conflictCount: number;
  criticalConflictCount: number;
  onOpenConflicts: () => void;
  onGenerate: () => void;
  onPublish: () => void;
  isGenerating: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoster,
  activeView,
  onViewChange,
  conflictCount,
  criticalConflictCount,
  onOpenConflicts,
  onGenerate,
  onPublish,
  isGenerating,
}) => {
  const views: { id: RosterViewMode; label: string; icon: any }[] = [
    { id: 'company', label: 'Company-Wide', icon: Building2 },
    { id: 'pod', label: 'Pod-Wise', icon: Users },
    { id: 'brand', label: 'Brand Coverage', icon: Layers },
    { id: 'process', label: 'Process-Wise', icon: Sliders },
    { id: 'employee', label: 'Employee-Wise', icon: User },
  ];

  const isPublished = currentRoster?.status === 'PUBLISHED';

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
      <div className="max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Context */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-100">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg text-slate-900 tracking-tight">Smart Roster</span>
                <span className="px-2 py-0.5 text-xs font-semibold bg-indigo-50 text-indigo-700 rounded-full border border-indigo-200">
                  DataStraw Ops
                </span>
                {isPublished && (
                  <span className="px-2 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Published
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {currentRoster ? `${currentRoster.name} • 32 Active Staff` : 'Select Month'}
              </p>
            </div>
          </div>

          {/* 5 View Switcher Tabs (Responsive Scrollable) */}
          <nav className="flex items-center bg-slate-100 p-1 rounded-xl space-x-1 border border-slate-200/80 overflow-x-auto max-w-[50%] sm:max-w-none">
            {views.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeView === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onViewChange(tab.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Actions & Conflict Bell */}
          <div className="flex items-center space-x-3">
            {/* Conflict Trigger */}
            <button
              onClick={onOpenConflicts}
              className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                criticalConflictCount > 0
                  ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 animate-pulse'
                  : conflictCount > 0
                  ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              }`}
              title="Click to view scheduling conflicts & recommended resolutions"
            >
              {criticalConflictCount > 0 ? (
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              ) : conflictCount > 0 ? (
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              ) : (
                <CheckCircle className="w-4 h-4 text-emerald-600" />
              )}
              <span>
                {conflictCount === 0
                  ? 'Zero Conflicts'
                  : `${criticalConflictCount} Critical Gaps (${conflictCount} Total)`}
              </span>
            </button>

            {/* Generate Button */}
            <button
              onClick={onGenerate}
              disabled={isGenerating}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95 transition-all shadow-sm disabled:opacity-60"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? 'Solving Roster...' : 'Generate Roster'}</span>
            </button>

            {/* Publish Button */}
            {currentRoster && !isPublished && (
              <button
                onClick={onPublish}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-all shadow-sm"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Publish</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
