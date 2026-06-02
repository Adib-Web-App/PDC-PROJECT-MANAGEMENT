import { addDays, formatDateInput, parseDate, startOfDay } from './dateUtils';

export function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function isWorkingDay(date: Date, holidayDates: Set<string>): boolean {
  if (isWeekend(date)) return false;
  return !holidayDates.has(formatDateInput(startOfDay(date)));
}

/** True if date is Saturday, Sunday, or in the public holiday list. */
export function isWeekendOrPublicHoliday(
  dateStr: string,
  holidayDates: Set<string>,
  options?: { excludeHolidayDate?: string },
): boolean {
  const d = parseDate(dateStr);
  if (!d) return false;
  if (isWeekend(d)) return true;
  const key = formatDateInput(startOfDay(d));
  if (options?.excludeHolidayDate && key === options.excludeHolidayDate) {
    return false;
  }
  return holidayDates.has(key);
}

/** First working day strictly after `date`. */
export function nextWorkingDayAfter(date: Date, holidayDates: Set<string>): Date {
  return nextOrSameWorkingDay(addDays(date, 1), holidayDates);
}

/** Advance to the next working day on or after `date`. */
export function nextOrSameWorkingDay(date: Date, holidayDates: Set<string>): Date {
  let cur = startOfDay(date);
  while (!isWorkingDay(cur, holidayDates)) {
    cur = addDays(cur, 1);
  }
  return cur;
}

/**
 * Plan Finish = Plan Start + Duration working days (inclusive).
 * Excludes Saturday, Sunday, and public holidays.
 */
export function calculateWorkingPlanFinish(
  planStart: string,
  durationDays: number,
  holidayDates: Set<string>,
): string {
  const start = parseDate(planStart);
  if (!start || durationDays < 1) return '';

  let current = nextOrSameWorkingDay(start, holidayDates);
  let remaining = durationDays - 1;

  while (remaining > 0) {
    current = addDays(current, 1);
    if (isWorkingDay(current, holidayDates)) {
      remaining -= 1;
    }
  }

  return formatDateInput(current);
}

/** Count working days from start through end (inclusive). */
export function countWorkingDaysInclusive(
  start: Date,
  end: Date,
  holidayDates: Set<string>,
): number {
  const from = startOfDay(start);
  const to = startOfDay(end);
  if (to < from) return 0;

  let count = 0;
  let cur = from;
  while (cur <= to) {
    if (isWorkingDay(cur, holidayDates)) count += 1;
    cur = addDays(cur, 1);
  }
  return count;
}

export function inferWorkingDuration(
  planStart: string,
  planFinish: string,
  holidayDates: Set<string>,
): number {
  const start = parseDate(planStart);
  const finish = parseDate(planFinish);
  if (!start || !finish) return 0;
  return countWorkingDaysInclusive(start, finish, holidayDates);
}

export function buildHolidayDateSet(
  holidays: Array<{ date: string }>,
): Set<string> {
  return new Set(holidays.map((h) => h.date).filter(Boolean));
}
