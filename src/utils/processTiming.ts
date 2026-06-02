import type {
  OverallStatus,
  ProcessKey,
  ProcessTiming,
  ScheduleItem,
  ScheduleProcesses,
} from '../types/schedule';
import { PROCESS_KEYS } from '../types/schedule';
import { addDays, formatDateInput, parseDate, startOfDay } from './dateUtils';
import {
  calculateWorkingPlanFinish,
  inferWorkingDuration,
} from './workingDays';

export function emptyProcess(): ProcessTiming {
  return {
    planStart: '',
    durationDays: 0,
    planFinish: '',
    actualStart: '',
    actualFinish: '',
  };
}

export function emptyProcesses(): ScheduleProcesses {
  return {
    fixture: emptyProcess(),
    ncp: emptyProcess(),
    machining: emptyProcess(),
  };
}

export function calculatePlanFinish(
  planStart: string,
  durationDays: number,
  holidayDates: Set<string> = new Set(),
): string {
  return calculateWorkingPlanFinish(planStart, durationDays, holidayDates);
}

export function withCalculatedPlanFinish(
  process: ProcessTiming,
  holidayDates: Set<string> = new Set(),
): ProcessTiming {
  const planFinish = calculatePlanFinish(
    process.planStart,
    process.durationDays,
    holidayDates,
  );
  return { ...process, planFinish };
}

export function normalizeProcesses(
  processes: ScheduleProcesses,
  holidayDates: Set<string> = new Set(),
): ScheduleProcesses {
  return {
    fixture: withCalculatedPlanFinish(processes.fixture, holidayDates),
    ncp: withCalculatedPlanFinish(processes.ncp, holidayDates),
    machining: withCalculatedPlanFinish(processes.machining, holidayDates),
  };
}

export function isProcessDelayed(
  process: ProcessTiming,
  holidayDates: Set<string> = new Set(),
  today = startOfDay(new Date()),
): boolean {
  const normalized = withCalculatedPlanFinish(process, holidayDates);
  if (normalized.actualFinish) return false;
  const finish = parseDate(normalized.planFinish);
  if (!finish) return false;
  return finish < today;
}

export function getDelayedProcesses(
  processes: ScheduleProcesses,
  holidayDates: Set<string> = new Set(),
  today = startOfDay(new Date()),
): ProcessKey[] {
  const normalized = normalizeProcesses(processes, holidayDates);
  return PROCESS_KEYS.filter((key) =>
    isProcessDelayed(normalized[key], holidayDates, today),
  );
}

export function allProcessesActuallyFinished(processes: ScheduleProcesses): boolean {
  return PROCESS_KEYS.every((key) => Boolean(processes[key].actualFinish));
}

export function anyProcessStarted(processes: ScheduleProcesses): boolean {
  return PROCESS_KEYS.some(
    (key) => processes[key].actualStart || processes[key].actualFinish,
  );
}

export function deriveOverallStatus(
  processes: ScheduleProcesses,
  holidayDates: Set<string> = new Set(),
): OverallStatus {
  const normalized = normalizeProcesses(processes, holidayDates);
  if (getDelayedProcesses(normalized, holidayDates).length > 0) return 'Delayed';
  if (allProcessesActuallyFinished(normalized)) return 'Completed';
  if (anyProcessStarted(normalized)) return 'In Progress';
  return 'Not Started';
}

export function normalizeScheduleItem(
  data: Omit<ScheduleItem, 'overallStatus'> & { overallStatus?: OverallStatus },
  holidayDates: Set<string> = new Set(),
): ScheduleItem {
  const processes = normalizeProcesses(data.processes, holidayDates);
  const overallStatus = deriveOverallStatus(processes, holidayDates);
  return { ...data, processes, overallStatus };
}

function legacyProcessFromFinish(
  finish: string,
  holidayDates: Set<string>,
  defaultDuration = 7,
): ProcessTiming {
  if (!finish) return emptyProcess();
  const end = parseDate(finish);
  if (!end) return emptyProcess();
  const start = addDays(end, -(defaultDuration - 1));
  return withCalculatedPlanFinish(
    {
      planStart: formatDateInput(start),
      durationDays: defaultDuration,
      planFinish: '',
      actualStart: '',
      actualFinish: '',
    },
    holidayDates,
  );
}

export function migrateLegacyItem(
  raw: Record<string, unknown>,
  holidayDates: Set<string> = new Set(),
): ScheduleItem {
  const base = raw as Partial<ScheduleItem> & {
    fixtureDesignCompletionDate?: string;
    ncpCompletionDate?: string;
    machiningDate?: string;
    processes?: ScheduleProcesses;
    stages?: ScheduleProcesses;
  };

  let processes: ScheduleProcesses;

  if (base.processes) {
    processes = {
      fixture: { ...emptyProcess(), ...base.processes.fixture },
      ncp: { ...emptyProcess(), ...base.processes.ncp },
      machining: { ...emptyProcess(), ...base.processes.machining },
    };
  } else if (base.stages) {
    const s = base.stages as {
      fixture?: Partial<ProcessTiming>;
      ncp?: Partial<ProcessTiming>;
      machining?: Partial<ProcessTiming>;
    };
    processes = {
      fixture: { ...emptyProcess(), ...s.fixture },
      ncp: { ...emptyProcess(), ...s.ncp },
      machining: { ...emptyProcess(), ...s.machining },
    };
  } else if (base.fixtureDesignCompletionDate) {
    processes = {
      fixture: legacyProcessFromFinish(
        base.fixtureDesignCompletionDate,
        holidayDates,
      ),
      ncp: legacyProcessFromFinish(base.ncpCompletionDate ?? '', holidayDates),
      machining: legacyProcessFromFinish(
        base.machiningDate ?? '',
        holidayDates,
        1,
      ),
    };
  } else {
    processes = emptyProcesses();
  }

  for (const key of PROCESS_KEYS) {
    const p = processes[key];
    if (p.planFinish && !p.planStart && p.durationDays < 1) {
      processes[key] = legacyProcessFromFinish(p.planFinish, holidayDates, 7);
    } else if (p.planStart && p.planFinish && p.durationDays < 1) {
      processes[key] = {
        ...p,
        durationDays: inferWorkingDuration(p.planStart, p.planFinish, holidayDates),
      };
    }
  }

  return normalizeScheduleItem(
    {
      id: String(base.id ?? crypto.randomUUID()),
      projectCode: String(base.projectCode ?? ''),
      partNumber: String(base.partNumber ?? ''),
      partDescription: String(base.partDescription ?? ''),
      fixtureDesigner: String(base.fixtureDesigner ?? ''),
      camProgrammer: String(base.camProgrammer ?? ''),
      camPriority: typeof base.camPriority === 'number' ? base.camPriority : 0,
      processes,
      createdAt: String(base.createdAt ?? new Date().toISOString()),
      updatedAt: String(base.updatedAt ?? new Date().toISOString()),
    },
    holidayDates,
  );
}

export function getActualDateRange(
  process: ProcessTiming,
): { start: Date; end: Date } | null {
  const start = parseDate(process.actualStart);
  const end = parseDate(process.actualFinish);
  if (start && end) return { start, end: end >= start ? end : start };
  if (start) return { start, end: start };
  if (end) return { start: end, end };
  return null;
}

export function getPlannedDateRange(
  process: ProcessTiming,
  holidayDates: Set<string> = new Set(),
): { start: Date; end: Date } | null {
  const normalized = withCalculatedPlanFinish(process, holidayDates);
  const start = parseDate(normalized.planStart);
  const end = parseDate(normalized.planFinish);
  if (start && end) return { start, end: end >= start ? end : start };
  if (start) return { start, end: start };
  return null;
}
