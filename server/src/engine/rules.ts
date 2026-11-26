import { BrandProcess, EmployeeAvailability } from '../types/index.js';

/**
 * Evaluates whether a given BrandProcess operates on a specific calendar date.
 */
export function doesBrandProcessOperate(
  bp: BrandProcess,
  dateStr: string,
  isPublicHoliday: boolean = false
): boolean {
  if (!bp.is_active) return false;
  const cal = bp.operating_calendar;
  if (!cal) return true; // Default fallback: operates

  const date = new Date(dateStr + 'T00:00:00Z');
  const dayOfWeek = date.getUTCDay(); // 0 = Sunday, 6 = Saturday

  // Check manual custom override dates
  if (cal.custom_override_dates && cal.custom_override_dates.includes(dateStr)) {
    return true;
  }

  // Check calendar type
  switch (cal.calendar_type) {
    case 'CONTINUOUS_365':
      // 365 days a year: Always operates (includes weekends & public holidays)
      return true;

    case 'EXCLUDE_PUBLIC_HOLIDAYS':
      // Operates weekends, but closed on public holidays
      if (isPublicHoliday && !cal.operates_on_public_holidays) {
        return false;
      }
      return true;

    case 'BUSINESS_DAYS_ONLY':
      // Closed on Sundays and public holidays (operates Monday-Saturday or Monday-Friday depending on flags)
      if (dayOfWeek === 0 && !cal.operates_on_sunday) {
        return false;
      }
      if (dayOfWeek === 6 && !cal.operates_on_saturday) {
        return false;
      }
      if (isPublicHoliday && !cal.operates_on_public_holidays) {
        return false;
      }
      return true;

    case 'CUSTOM':
      if (dayOfWeek === 0 && !cal.operates_on_sunday) return false;
      if (dayOfWeek === 6 && !cal.operates_on_saturday) return false;
      if (isPublicHoliday && !cal.operates_on_public_holidays) return false;
      return true;

    default:
      return true;
  }
}

/**
 * Checks if a specific date is a Sunday
 */
export function isSunday(dateStr: string): boolean {
  const d = new Date(dateStr + 'T00:00:00Z');
  return d.getUTCDay() === 0;
}

/**
 * Checks if a specific date is a Saturday
 */
export function isSaturday(dateStr: string): boolean {
  const d = new Date(dateStr + 'T00:00:00Z');
  return d.getUTCDay() === 6;
}

/**
 * Finds employee availability record for a given date
 */
export function getEmployeeAvailability(
  employeeId: string,
  dateStr: string,
  availabilities: EmployeeAvailability[]
): EmployeeAvailability | undefined {
  return availabilities.find(
    (a) => a.employee_id === employeeId && a.date === dateStr && a.approval_status === 'APPROVED'
  );
}
