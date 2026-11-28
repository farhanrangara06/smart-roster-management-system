import { Request, Response } from 'express';
import { supabase } from '../config/supabase.js';
import { generateMonthlyRoster } from '../engine/scheduler.js';
import { validateRoster } from '../engine/validator.js';
import {
  Brand,
  BrandProcess,
  Employee,
  EmployeeAssignment,
  EmployeeAvailability,
  OperatingCalendar,
  Process,
  RosterAssignment,
  SchedulingContext,
} from '../types/index.js';

// In-memory cache for instant loads
let cachedContext: SchedulingContext | null = null;
let cachedContextTimestamp = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

// Helper to chunk arrays for Supabase batch operations
function chunkArray<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
}

// Helper to construct scheduling context from Supabase with caching
export async function fetchSchedulingContext(year: number, month: number, forceRefresh = false): Promise<SchedulingContext> {
  const now = Date.now();
  if (!forceRefresh && cachedContext && now - cachedContextTimestamp < CACHE_TTL_MS && cachedContext.year === year && cachedContext.month === month) {
    return cachedContext;
  }

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const dates: string[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const padDay = String(day).padStart(2, '0');
    const padMonth = String(month).padStart(2, '0');
    dates.push(`${year}-${padMonth}-${padDay}`);
  }

  const startDate = dates[0];
  const endDate = dates[dates.length - 1];

  const [
    { data: pods },
    { data: employees },
    { data: brands },
    { data: processes },
    { data: brandProcesses },
    { data: operatingCalendars },
    { data: assignments },
    { data: availabilities },
  ] = await Promise.all([
    supabase.from('pods').select('*'),
    supabase.from('employees').select('*').eq('is_active', true),
    supabase.from('brands').select('*').eq('is_active', true),
    supabase.from('processes').select('*'),
    supabase.from('brand_processes').select('*').eq('is_active', true),
    supabase.from('operating_calendars').select('*'),
    supabase.from('employee_assignments').select('*'),
    supabase
      .from('employee_availability')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate),
  ]);

  const enrichedBrandProcesses: BrandProcess[] = (brandProcesses || []).map((bp: any) => ({
    ...bp,
    brand: (brands || []).find((b: Brand) => b.id === bp.brand_id),
    process: (processes || []).find((p: Process) => p.id === bp.process_id),
    operating_calendar: (operatingCalendars || []).find(
      (c: OperatingCalendar) => c.brand_process_id === bp.id
    ),
  }));

  cachedContext = {
    year,
    month,
    daysInMonth,
    dates,
    employees: employees || [],
    pods: pods || [],
    brands: brands || [],
    processes: processes || [],
    brandProcesses: enrichedBrandProcesses,
    assignments: assignments || [],
    availabilities: availabilities || [],
  };
  cachedContextTimestamp = now;

  return cachedContext;
}

// In-memory cache for full roster details
let cachedRosterPayload: any = null;
let cachedRosterTimestamp = 0;

export async function getInitialState(req: Request, res: Response) {
  try {
    const now = Date.now();
    if (cachedRosterPayload && now - cachedRosterTimestamp < CACHE_TTL_MS) {
      return res.json(cachedRosterPayload);
    }

    const year = 2026;
    const month = 11;
    const context = await fetchSchedulingContext(year, month);

    // Get latest roster
    const { data: rosters } = await supabase
      .from('rosters')
      .select('*')
      .eq('year', year)
      .eq('month', month)
      .order('created_at', { ascending: false })
      .limit(1);

    const latestRoster = rosters && rosters.length > 0 ? rosters[0] : null;

    let assignments: any[] = [];
    let conflicts: any[] = [];

    if (latestRoster) {
      const [
        { data: aData },
        { data: cData },
      ] = await Promise.all([
        supabase.from('roster_assignments').select('*').eq('roster_id', latestRoster.id).order('date', { ascending: true }),
        supabase.from('roster_conflicts').select('*').eq('roster_id', latestRoster.id).order('detected_at', { ascending: false }),
      ]);
      assignments = aData || [];
      conflicts = cData || [];
    }

    cachedRosterPayload = {
      meta: {
        pods: context.pods,
        employees: context.employees,
        brands: context.brands,
        processes: context.processes,
        brandProcesses: context.brandProcesses,
        assignments: context.assignments,
        availabilities: context.availabilities,
      },
      roster: latestRoster,
      assignments,
      conflicts,
    };
    cachedRosterTimestamp = now;

    return res.json(cachedRosterPayload);
  } catch (err: any) {
    console.error('Error in getInitialState:', err);
    return res.status(500).json({ error: err.message });
  }
}

export async function listRosters(req: Request, res: Response) {
  try {
    const { data, error } = await supabase
      .from('rosters')
      .select('*')
      .order('year', { ascending: false })
      .order('month', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    return res.json(data || []);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

export async function getRosterById(req: Request, res: Response) {
  try {
    const { id } = req.params;

    const [
      { data: roster, error: rErr },
      { data: assignments, error: aErr },
      { data: conflicts, error: cErr },
    ] = await Promise.all([
      supabase.from('rosters').select('*').eq('id', id).single(),
      supabase
        .from('roster_assignments')
        .select('*')
        .eq('roster_id', id)
        .order('date', { ascending: true }),
      supabase
        .from('roster_conflicts')
        .select('*')
        .eq('roster_id', id)
        .order('detected_at', { ascending: false }),
    ]);

    if (rErr) return res.status(404).json({ error: 'Roster not found' });
    if (aErr) return res.status(500).json({ error: aErr.message });

    return res.json({
      roster,
      assignments: assignments || [],
      conflicts: conflicts || [],
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

export async function generateRoster(req: Request, res: Response) {
  try {
    const { year, month, name } = req.body;

    if (!year || !month) {
      return res.status(400).json({ error: 'Year and month are required' });
    }

    const rosterName = name || `Roster ${year}-${String(month).padStart(2, '0')}`;

    // 1. Fetch scheduling context
    const context = await fetchSchedulingContext(Number(year), Number(month));

    // 2. Check if a roster already exists for this year/month
    let { data: existingRoster } = await supabase
      .from('rosters')
      .select('id')
      .eq('year', Number(year))
      .eq('month', Number(month))
      .maybeSingle();

    let rosterId: string;

    if (existingRoster) {
      rosterId = existingRoster.id;
      // Delete old assignments and conflicts for clean regeneration
      await supabase.from('roster_conflicts').delete().eq('roster_id', rosterId);
      await supabase.from('roster_assignments').delete().eq('roster_id', rosterId);
    } else {
      const { data: newRoster, error: createErr } = await supabase
        .from('rosters')
        .insert({
          name: rosterName,
          year: Number(year),
          month: Number(month),
          status: 'GENERATING',
        })
        .select()
        .single();

      if (createErr || !newRoster) {
        return res.status(500).json({ error: 'Failed to create roster record', details: createErr });
      }
      rosterId = newRoster.id;
    }

    // 3. Run Scheduling Engine
    const { assignments, conflicts } = generateMonthlyRoster(rosterId, context);

    // 4. Batch insert assignments into Supabase
    const cleanAssignments = assignments.map((a) => ({
      roster_id: rosterId,
      employee_id: a.employee_id,
      brand_process_id: a.brand_process_id || null,
      date: a.date,
      shift_status: a.shift_status,
      is_manual_override: a.is_manual_override || false,
      override_reason: a.override_reason || null,
    }));

    const chunks = chunkArray(cleanAssignments, 300);
    for (const chunk of chunks) {
      const { error: insErr } = await supabase.from('roster_assignments').insert(chunk);
      if (insErr) {
        console.error('Error inserting assignments chunk:', insErr);
        return res.status(500).json({ error: 'Failed to save assignments', details: insErr });
      }
    }

    // 5. Batch insert conflicts
    if (conflicts.length > 0) {
      const cleanConflicts = conflicts.map((c) => ({
        roster_id: rosterId,
        severity: c.severity,
        conflict_type: c.conflict_type,
        conflict_date: c.conflict_date,
        brand_process_id: c.brand_process_id || null,
        employee_id: c.employee_id || null,
        message: c.message,
        resolution_suggestions: c.resolution_suggestions || [],
        is_resolved: false,
      }));

      await supabase.from('roster_conflicts').insert(cleanConflicts);
    }

    // 6. Update Roster Status
    const criticalConflicts = conflicts.filter((c) => c.severity === 'CRITICAL_HARD_STOP');
    const finalStatus =
      conflicts.length === 0
        ? 'VALIDATED_CLEAN'
        : criticalConflicts.length > 0
        ? 'VALIDATED_WITH_CONFLICTS'
        : 'VALIDATED_CLEAN';

    const { data: updatedRoster, error: updErr } = await supabase
      .from('rosters')
      .update({
        status: finalStatus,
        total_shifts: assignments.length,
        total_conflicts: conflicts.length,
        generated_at: new Date().toISOString(),
      })
      .eq('id', rosterId)
      .select()
      .single();

    // Invalidate cached initial state
    cachedRosterPayload = null;

    if (updErr) return res.status(500).json({ error: updErr.message });

    return res.json({
      roster: updatedRoster,
      assignments,
      conflicts,
      stats: {
        totalShifts: assignments.length,
        totalConflicts: conflicts.length,
        criticalCount: criticalConflicts.length,
      },
    });
  } catch (err: any) {
    console.error('Error in generateRoster:', err);
    return res.status(500).json({ error: err.message || 'Generation failed' });
  }
}

export async function overrideAssignment(req: Request, res: Response) {
  try {
    const { id: rosterId } = req.params;
    const {
      employee_id,
      date,
      shift_status,
      brand_process_id,
      override_reason,
    } = req.body;

    if (!employee_id || !date || !shift_status) {
      return res.status(400).json({ error: 'Missing required assignment fields' });
    }

    // 1. Upsert assignment in Supabase
    const { error: upsertErr } = await supabase.from('roster_assignments').upsert(
      {
        roster_id: rosterId,
        employee_id,
        date,
        shift_status,
        brand_process_id: brand_process_id || null,
        is_manual_override: true,
        override_reason: override_reason || 'Manual override by Operations Manager',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'roster_id,employee_id,date' }
    );

    if (upsertErr) {
      return res.status(500).json({ error: 'Failed to update assignment', details: upsertErr });
    }

    // 2. Fetch full current roster assignments to revalidate
    const { data: allAssignments, error: aErr } = await supabase
      .from('roster_assignments')
      .select('*')
      .eq('roster_id', rosterId);

    if (aErr || !allAssignments) {
      return res.status(500).json({ error: 'Failed to fetch updated assignments for revalidation' });
    }

    // 3. Fetch roster meta for context
    const { data: roster } = await supabase.from('rosters').select('*').eq('id', rosterId).single();
    if (!roster) return res.status(404).json({ error: 'Roster not found' });

    const context = await fetchSchedulingContext(roster.year, roster.month);

    // 4. Run Re-Validation
    const newConflicts = validateRoster({
      rosterId,
      dates: context.dates,
      employees: context.employees,
      brandProcesses: context.brandProcesses,
      assignments: context.assignments,
      availabilities: context.availabilities,
      rosterAssignments: allAssignments as RosterAssignment[],
    });

    // 5. Replace conflicts in Supabase
    await supabase.from('roster_conflicts').delete().eq('roster_id', rosterId);
    if (newConflicts.length > 0) {
      const cleanConflicts = newConflicts.map((c) => ({
        roster_id: rosterId,
        severity: c.severity,
        conflict_type: c.conflict_type,
        conflict_date: c.conflict_date,
        brand_process_id: c.brand_process_id || null,
        employee_id: c.employee_id || null,
        message: c.message,
        resolution_suggestions: c.resolution_suggestions || [],
        is_resolved: false,
      }));
      await supabase.from('roster_conflicts').insert(cleanConflicts);
    }

    // 6. Update roster summary status
    const critical = newConflicts.filter((c) => c.severity === 'CRITICAL_HARD_STOP');
    const status = critical.length > 0 ? 'VALIDATED_WITH_CONFLICTS' : 'VALIDATED_CLEAN';

    await supabase
      .from('rosters')
      .update({
        status,
        total_conflicts: newConflicts.length,
      })
      .eq('id', rosterId);

    cachedRosterPayload = null;

    return res.json({
      success: true,
      conflicts: newConflicts,
      totalConflicts: newConflicts.length,
      status,
    });
  } catch (err: any) {
    console.error('Error overriding assignment:', err);
    return res.status(500).json({ error: err.message });
  }
}

export async function applyResolution(req: Request, res: Response) {
  try {
    const { id: rosterId, conflictId } = req.params;
    const { target_employee_id, brand_process_id, date } = req.body;

    if (!target_employee_id || !brand_process_id || !date) {
      return res.status(400).json({ error: 'Missing required resolution parameters' });
    }

    // Assign the backup employee to WORKING on that brand process and date
    const { error: upsertErr } = await supabase.from('roster_assignments').upsert(
      {
        roster_id: rosterId,
        employee_id: target_employee_id,
        date,
        shift_status: 'WORKING',
        brand_process_id,
        is_manual_override: true,
        override_reason: 'Automated backup resolution applied',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'roster_id,employee_id,date' }
    );

    if (upsertErr) {
      return res.status(500).json({ error: 'Failed to apply backup resolution', details: upsertErr });
    }

    // Mark conflict as resolved or revalidate
    if (conflictId) {
      await supabase
        .from('roster_conflicts')
        .update({ is_resolved: true })
        .eq('id', conflictId);
    }

    // Revalidate
    const { data: roster } = await supabase.from('rosters').select('*').eq('id', rosterId).single();
    if (roster) {
      const { data: allAssignments } = await supabase
        .from('roster_assignments')
        .select('*')
        .eq('roster_id', rosterId);

      const context = await fetchSchedulingContext(roster.year, roster.month);
      const newConflicts = validateRoster({
        rosterId,
        dates: context.dates,
        employees: context.employees,
        brandProcesses: context.brandProcesses,
        assignments: context.assignments,
        availabilities: context.availabilities,
        rosterAssignments: (allAssignments || []) as RosterAssignment[],
      });

      await supabase.from('roster_conflicts').delete().eq('roster_id', rosterId);
      if (newConflicts.length > 0) {
        const cleanConflicts = newConflicts.map((c) => ({
          roster_id: rosterId,
          severity: c.severity,
          conflict_type: c.conflict_type,
          conflict_date: c.conflict_date,
          brand_process_id: c.brand_process_id || null,
          employee_id: c.employee_id || null,
          message: c.message,
          resolution_suggestions: c.resolution_suggestions || [],
          is_resolved: false,
        }));
        await supabase.from('roster_conflicts').insert(cleanConflicts);
      }

      const critical = newConflicts.filter((c) => c.severity === 'CRITICAL_HARD_STOP');
      const status = critical.length > 0 ? 'VALIDATED_WITH_CONFLICTS' : 'VALIDATED_CLEAN';
      await supabase.from('rosters').update({ status, total_conflicts: newConflicts.length }).eq('id', rosterId);

      return res.json({
        success: true,
        message: 'Resolution applied and roster revalidated.',
        conflicts: newConflicts,
      });
    }

    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}

export async function publishRoster(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('rosters')
      .update({
        status: 'PUBLISHED',
        published_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    return res.json(data);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}
