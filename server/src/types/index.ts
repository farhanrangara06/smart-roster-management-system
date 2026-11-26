// Domain Data Models & Transfer Objects

export type AvailabilityType = 'AVAILABLE' | 'WEEKLY_OFF' | 'PLANNED_LEAVE' | 'COMP_OFF' | 'PUBLIC_HOLIDAY';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type ShiftStatus = 'WORKING' | 'WEEKLY_OFF' | 'LEAVE' | 'COMP_OFF' | 'HOLIDAY' | 'STANDBY';
export type CalendarType = 'CONTINUOUS_365' | 'EXCLUDE_PUBLIC_HOLIDAYS' | 'BUSINESS_DAYS_ONLY' | 'CUSTOM';
export type AllocationRole = 'PRIMARY' | 'SECONDARY' | 'FLOATING_BACKUP';
export type ConflictSeverity = 'CRITICAL_HARD_STOP' | 'WARNING_SOFT_CONSTRAINT' | 'INFORMATIONAL';
export type RosterStatus = 'DRAFT' | 'GENERATING' | 'VALIDATED_WITH_CONFLICTS' | 'VALIDATED_CLEAN' | 'PUBLISHED';

export interface Pod {
  id: string;
  name: string;
  lead_employee_id?: string | null;
  description?: string | null;
}

export interface Employee {
  id: string;
  employee_code: string;
  full_name: string;
  email: string;
  pod_id: string;
  role: string;
  weekly_off_quota: number;
  default_weekly_off_day: string;
  max_consecutive_days: number;
  is_active: boolean;
}

export interface Brand {
  id: string;
  name: string;
  code: string;
  tier_or_sla: string;
  is_active: boolean;
}

export interface Process {
  id: string;
  name: string;
  code: string;
  description?: string;
}

export interface OperatingCalendar {
  id: string;
  brand_process_id: string;
  calendar_type: CalendarType;
  operates_on_sunday: boolean;
  operates_on_saturday: boolean;
  operates_on_public_holidays: boolean;
  custom_override_dates: string[];
}

export interface BrandProcess {
  id: string;
  brand_id: string;
  process_id: string;
  required_headcount_per_day: number;
  is_active: boolean;
  brand?: Brand;
  process?: Process;
  operating_calendar?: OperatingCalendar;
  assignments?: EmployeeAssignment[];
}

export interface EmployeeAssignment {
  id: string;
  employee_id: string;
  brand_process_id: string;
  allocation_role: AllocationRole;
  is_primary: boolean;
  employee?: Employee;
  brand_process?: BrandProcess;
}

export interface EmployeeAvailability {
  id: string;
  employee_id: string;
  date: string; // YYYY-MM-DD
  availability_type: AvailabilityType;
  approval_status: ApprovalStatus;
  reason?: string | null;
}

export interface RosterAssignment {
  id?: string;
  roster_id: string;
  employee_id: string;
  brand_process_id?: string | null;
  date: string; // YYYY-MM-DD
  shift_status: ShiftStatus;
  is_manual_override?: boolean;
  override_reason?: string | null;
  employee?: Employee;
  brand_process?: BrandProcess;
}

export interface RosterConflict {
  id?: string;
  roster_id: string;
  severity: ConflictSeverity;
  conflict_type: string;
  conflict_date: string;
  brand_process_id?: string | null;
  employee_id?: string | null;
  message: string;
  resolution_suggestions: ResolutionSuggestion[];
  is_resolved?: boolean;
  brand_process?: BrandProcess;
  employee?: Employee;
}

export interface ResolutionSuggestion {
  type: 'ASSIGN_BACKUP' | 'SWAP_SHIFT' | 'OVERTIME_REQUEST' | 'ADJUST_OPERATING_RULE';
  description: string;
  target_employee_id?: string;
  target_employee_name?: string;
  target_brand_process_id?: string;
}

export interface Roster {
  id: string;
  name: string;
  year: number;
  month: number;
  status: RosterStatus;
  total_shifts: number;
  total_conflicts: number;
  generated_at?: string;
  published_at?: string;
  created_at?: string;
}

export interface SchedulingContext {
  year: number;
  month: number;
  daysInMonth: number;
  dates: string[]; // ['2026-11-01', ... '2026-11-30']
  employees: Employee[];
  pods: Pod[];
  brands: Brand[];
  processes: Process[];
  brandProcesses: BrandProcess[];
  assignments: EmployeeAssignment[];
  availabilities: EmployeeAvailability[]; // leaves, holidays, etc.
}
