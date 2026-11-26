import { Request, Response } from 'express';
import { supabase } from '../config/supabase.js';

export async function getOrganizationMeta(req: Request, res: Response) {
  try {
    const [
      { data: pods, error: podsErr },
      { data: employees, error: empErr },
      { data: brands, error: brandErr },
      { data: processes, error: procErr },
      { data: brandProcesses, error: bpErr },
      { data: operatingCalendars, error: calErr },
      { data: assignments, error: assignErr },
      { data: availabilities, error: availErr },
    ] = await Promise.all([
      supabase.from('pods').select('*').order('name'),
      supabase.from('employees').select('*').order('employee_code'),
      supabase.from('brands').select('*').order('name'),
      supabase.from('processes').select('*').order('code'),
      supabase.from('brand_processes').select('*'),
      supabase.from('operating_calendars').select('*'),
      supabase.from('employee_assignments').select('*'),
      supabase.from('employee_availability').select('*'),
    ]);

    if (podsErr || empErr || brandErr || procErr || bpErr || calErr || assignErr || availErr) {
      const err = podsErr || empErr || brandErr || procErr || bpErr || calErr || assignErr || availErr;
      return res.status(500).json({ error: 'Failed to fetch meta data', details: err });
    }

    // Assemble rich nested structure for brand_processes
    const enrichedBrandProcesses = (brandProcesses || []).map((bp) => {
      const brand = brands?.find((b) => b.id === bp.brand_id);
      const process = processes?.find((p) => p.id === bp.process_id);
      const calendar = operatingCalendars?.find((c) => c.brand_process_id === bp.id);
      const bpAssigns = assignments?.filter((a) => a.brand_process_id === bp.id) || [];
      return {
        ...bp,
        brand,
        process,
        operating_calendar: calendar,
        assignments: bpAssigns,
      };
    });

    return res.json({
      pods: pods || [],
      employees: employees || [],
      brands: brands || [],
      processes: processes || [],
      brandProcesses: enrichedBrandProcesses,
      assignments: assignments || [],
      availabilities: availabilities || [],
    });
  } catch (error: any) {
    console.error('Error fetching meta:', error);
    return res.status(500).json({ error: error.message || 'Server error' });
  }
}
