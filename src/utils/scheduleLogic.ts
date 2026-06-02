import type {
  DashboardStats,
  GanttRow,
  GanttStageBar,
  OverallStatus,
  ProcessKey,
  ScheduleFilters,
  ScheduleItem,
} from '../types/schedule';
import { PROCESS_KEYS } from '../types/schedule';
import { addDays, parseDate, startOfDay, startOfWeek } from './dateUtils';
import {
  getActualDateRange,
  getDelayedProcesses,
  getPlannedDateRange,
  isProcessDelayed,
  withCalculatedPlanFinish,
} from './processTiming';

export { addDays, daysBetween, formatDateInput, parseDate, startOfDay, startOfWeek } from './dateUtils';
export { deriveOverallStatus, calculatePlanFinish } from './processTiming';

export function isCompletedStatus(status: OverallStatus): boolean {
  return status === 'Completed';
}

export function isInProgressStatus(status: OverallStatus): boolean {
  return status === 'In Progress';
}

export function isItemDelayed(item: ScheduleItem): boolean {
  return item.overallStatus === 'Delayed';
}

export function applyFilters(
  items: ScheduleItem[],
  filters: ScheduleFilters,
): ScheduleItem[] {
  return items.filter((item) => {
    if (
      filters.projectCode &&
      !item.projectCode.toLowerCase().includes(filters.projectCode.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.fixtureDesigner &&
      !item.fixtureDesigner
        .toLowerCase()
        .includes(filters.fixtureDesigner.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.camProgrammer &&
      !item.camProgrammer.toLowerCase().includes(filters.camProgrammer.toLowerCase())
    ) {
      return false;
    }
    if (filters.overallStatus && item.overallStatus !== filters.overallStatus) {
      return false;
    }
    return true;
  });
}

export function computeDashboardStats(
  items: ScheduleItem[],
  holidayDates: Set<string> = new Set(),
): DashboardStats {
  const today = startOfDay(new Date());
  const weekAhead = addDays(today, 7);

  return {
    total: items.length,
    completed: items.filter((i) => i.overallStatus === 'Completed').length,
    delayed: items.filter((i) => i.overallStatus === 'Delayed').length,
    inProgress: items.filter((i) => i.overallStatus === 'In Progress').length,
    upcomingMachining: items.filter((i) => {
      const m = withCalculatedPlanFinish(i.processes.machining, holidayDates);
      const d = parseDate(m.planStart) ?? parseDate(m.planFinish);
      if (!d || i.overallStatus === 'Completed') return false;
      return d >= today && d <= weekAhead;
    }).length,
  };
}

const LANE_INDEX: Record<ProcessKey, number> = {
  fixture: 0,
  ncp: 1,
  machining: 2,
};

export function buildGanttRows(
  items: ScheduleItem[],
  holidayDates: Set<string> = new Set(),
): GanttRow[] {
  return items.map((item) => {
    const bars: GanttStageBar[] = [];
    const delayedProcesses = getDelayedProcesses(item.processes, holidayDates);

    for (const key of PROCESS_KEYS) {
      const process = withCalculatedPlanFinish(item.processes[key], holidayDates);
      const lane = LANE_INDEX[key];
      const processDelayed = isProcessDelayed(process, holidayDates);

      const planned = getPlannedDateRange(process, holidayDates);
      if (planned) {
        bars.push({
          stage: key,
          kind: 'planned',
          lane,
          start: planned.start,
          end: planned.end,
          processDelayed,
        });
      }

      const actual = getActualDateRange(process);
      if (actual) {
        bars.push({
          stage: key,
          kind: 'actual',
          lane,
          start: actual.start,
          end: actual.end,
          processDelayed,
        });
      }
    }

    return {
      item,
      label: `${item.projectCode} / ${item.partNumber}`,
      isDelayed: delayedProcesses.length > 0,
      delayedProcesses,
      bars,
    };
  });
}

export function getGanttRange(rows: GanttRow[]): { start: Date; end: Date } {
  const today = startOfDay(new Date());
  let start = addDays(today, -14);
  let end = addDays(today, 60);

  for (const row of rows) {
    for (const bar of row.bars) {
      if (bar.start < start) start = new Date(bar.start);
      if (bar.end > end) end = new Date(bar.end);
    }
  }

  return { start: startOfDay(start), end: startOfDay(end) };
}

export function generateDayColumns(start: Date, end: Date): Date[] {
  const cols: Date[] = [];
  let cur = startOfDay(start);
  const last = startOfDay(end);
  while (cur <= last) {
    cols.push(new Date(cur));
    cur = addDays(cur, 1);
  }
  return cols;
}

export function generateWeekColumns(start: Date, end: Date): Date[] {
  const cols: Date[] = [];
  let cur = startOfWeek(start);
  const last = startOfWeek(end);
  while (cur <= last) {
    cols.push(new Date(cur));
    cur = addDays(cur, 7);
  }
  return cols;
}

export function statusBadgeClass(status: OverallStatus): string {
  if (status === 'Delayed') return 'badge badge--delayed';
  if (status === 'Completed') return 'badge badge--completed';
  if (status === 'In Progress') return 'badge badge--progress';
  return 'badge badge--neutral';
}
