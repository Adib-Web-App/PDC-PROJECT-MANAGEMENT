import type { ProcessTiming, ScheduleItem } from '../types/schedule';
import { formatDateInput, parseDate, startOfDay } from './dateUtils';
import { normalizeScheduleItem } from './processTiming';
import {
  calculateWorkingPlanFinish,
  nextOrSameWorkingDay,
  nextWorkingDayAfter,
} from './workingDays';

export function getUniqueCamProgrammers(items: ScheduleItem[]): string[] {
  const names = new Set<string>();
  for (const item of items) {
    const name = item.camProgrammer?.trim();
    if (name) names.add(name);
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

export function sortByCamPriority(items: ScheduleItem[]): ScheduleItem[] {
  return [...items].sort((a, b) => {
    const pa = a.camPriority > 0 ? a.camPriority : 9999;
    const pb = b.camPriority > 0 ? b.camPriority : 9999;
    if (pa !== pb) return pa - pb;
    return a.partNumber.localeCompare(b.partNumber);
  });
}

function firstItemAnchor(item: ScheduleItem, holidayDates: Set<string>): Date {
  const today = startOfDay(new Date());
  const fixtureFinish = parseDate(item.processes.fixture.planFinish);
  if (fixtureFinish && fixtureFinish >= today) {
    return nextWorkingDayAfter(fixtureFinish, holidayDates);
  }
  return nextOrSameWorkingDay(today, holidayDates);
}

function planProcess(
  process: ProcessTiming,
  startDate: Date,
  holidayDates: Set<string>,
): { process: ProcessTiming; endDate: Date } | null {
  if (process.durationDays < 1) return null;

  const planStart = formatDateInput(nextOrSameWorkingDay(startDate, holidayDates));
  const planFinish = calculateWorkingPlanFinish(
    planStart,
    process.durationDays,
    holidayDates,
  );
  const end = parseDate(planFinish);
  if (!end) return null;

  return {
    process: { ...process, planStart, planFinish },
    endDate: end,
  };
}

function planItemProcesses(
  item: ScheduleItem,
  startDate: Date,
  holidayDates: Set<string>,
): ScheduleItem['processes'] {
  const processes = {
    fixture: { ...item.processes.fixture },
    ncp: { ...item.processes.ncp },
    machining: { ...item.processes.machining },
  };

  let cursor = startDate;
  const ncpPlanned = planProcess(processes.ncp, cursor, holidayDates);
  if (ncpPlanned) {
    processes.ncp = ncpPlanned.process;
    cursor = nextWorkingDayAfter(ncpPlanned.endDate, holidayDates);
  }

  const machPlanned = planProcess(processes.machining, cursor, holidayDates);
  if (machPlanned) {
    processes.machining = machPlanned.process;
  }

  return processes;
}

/**
 * Auto-plan NCP then Machining for items with camPriority >= 1.
 * Uses the same schedule item IDs as the master schedule.
 */
export function autoPlanCamProgrammerQueue(
  allItems: ScheduleItem[],
  camProgrammer: string,
  holidayDates: Set<string>,
): ScheduleItem[] {
  const key = camProgrammer.trim().toLowerCase();
  const prioritized = sortByCamPriority(
    allItems.filter(
      (i) =>
        i.camProgrammer.trim().toLowerCase() === key && i.camPriority > 0,
    ),
  );

  const updates = new Map<string, ScheduleItem>();
  let cursor: Date | null = null;

  for (let i = 0; i < prioritized.length; i++) {
    const item = prioritized[i];
    const startDate =
      i === 0
        ? firstItemAnchor(item, holidayDates)
        : (cursor ?? nextOrSameWorkingDay(new Date(), holidayDates));

    const processes = planItemProcesses(item, startDate, holidayDates);
    const updated = normalizeScheduleItem({ ...item, processes }, holidayDates);
    updates.set(item.id, updated);

    const machEnd = parseDate(updated.processes.machining.planFinish);
    const ncpEnd = parseDate(updated.processes.ncp.planFinish);
    const lastEnd = machEnd ?? ncpEnd;
    cursor = lastEnd ? nextWorkingDayAfter(lastEnd, holidayDates) : null;
  }

  return allItems.map((item) => updates.get(item.id) ?? item);
}
