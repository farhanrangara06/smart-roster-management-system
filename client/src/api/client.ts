import {
  OrganizationMeta,
  Roster,
  RosterAssignment,
  RosterConflict,
} from '../types/index.js';

const API_BASE = '/api';

export async function fetchInitialState(): Promise<{
  meta: OrganizationMeta;
  roster: Roster | null;
  assignments: RosterAssignment[];
  conflicts: RosterConflict[];
}> {
  const res = await fetch(`${API_BASE}/rosters/initial-state`);
  if (!res.ok) throw new Error('Failed to load initial application state');
  return res.json();
}

export async function fetchMeta(): Promise<OrganizationMeta> {
  const res = await fetch(`${API_BASE}/meta/organization`);
  if (!res.ok) throw new Error('Failed to load organization metadata');
  return res.json();
}

export async function fetchRosters(): Promise<Roster[]> {
  const res = await fetch(`${API_BASE}/rosters`);
  if (!res.ok) throw new Error('Failed to fetch rosters');
  return res.json();
}

export async function fetchRosterDetails(id: string): Promise<{
  roster: Roster;
  assignments: RosterAssignment[];
  conflicts: RosterConflict[];
}> {
  const res = await fetch(`${API_BASE}/rosters/${id}`);
  if (!res.ok) throw new Error('Failed to fetch roster details');
  return res.json();
}

export async function generateRosterApi(
  year: number,
  month: number,
  name?: string
): Promise<{
  roster: Roster;
  assignments: RosterAssignment[];
  conflicts: RosterConflict[];
  stats: any;
}> {
  const res = await fetch(`${API_BASE}/rosters/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ year, month, name }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to generate roster');
  }
  return res.json();
}

export async function overrideShiftApi(
  rosterId: string,
  payload: {
    employee_id: string;
    date: string;
    shift_status: string;
    brand_process_id?: string | null;
    override_reason?: string;
  }
): Promise<{
  success: boolean;
  conflicts: RosterConflict[];
  totalConflicts: number;
  status: string;
}> {
  const res = await fetch(`${API_BASE}/rosters/${rosterId}/assignments/override`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to update shift');
  }
  return res.json();
}

export async function resolveConflictApi(
  rosterId: string,
  conflictId: string,
  payload: {
    target_employee_id: string;
    brand_process_id: string;
    date: string;
  }
): Promise<{
  success: boolean;
  message: string;
  conflicts: RosterConflict[];
}> {
  const res = await fetch(`${API_BASE}/rosters/${rosterId}/conflicts/${conflictId}/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to resolve conflict');
  }
  return res.json();
}

export async function publishRosterApi(rosterId: string): Promise<Roster> {
  const res = await fetch(`${API_BASE}/rosters/${rosterId}/publish`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to publish roster');
  return res.json();
}
