export const OVERALL_STATUSES = [
  'Not Started',
  'In Progress',
  'Delayed',
  'Completed',
] as const;

export type OverallStatus = (typeof OVERALL_STATUSES)[number];

export const PROCESS_KEYS = ['fixture', 'ncp', 'machining'] as const;
export type ProcessKey = (typeof PROCESS_KEYS)[number];

export const PROCESS_LABELS: Record<ProcessKey, string> = {
  fixture: 'Fixture Design',
  ncp: 'NCP',
  machining: 'Machining',
};

/** User-editable process fields; planFinish is computed on save. */
export interface ProcessTiming {
  planStart: string;
  durationDays: number;
  planFinish: string;
  actualStart: string;
  actualFinish: string;
}

export interface ScheduleProcesses {
  fixture: ProcessTiming;
  ncp: ProcessTiming;
  machining: ProcessTiming;
}

export interface ScheduleItem {
  id: string;
  projectCode: string;
  partNumber: string;
  partDescription: string;
  fixtureDesigner: string;
  camProgrammer: string;
  /** CAM planning queue order (1 = first). 0 = not in auto-plan queue. */
  camPriority: number;
  processes: ScheduleProcesses;
  overallStatus: OverallStatus;
  createdAt: string;
  updatedAt: string;
}

export type ScheduleFormData = Omit<
  ScheduleItem,
  'id' | 'createdAt' | 'updatedAt' | 'overallStatus'
>;

export interface ScheduleFilters {
  projectCode: string;
  fixtureDesigner: string;
  camProgrammer: string;
  overallStatus: string;
}

export const EMPTY_FILTERS: ScheduleFilters = {
  projectCode: '',
  fixtureDesigner: '',
  camProgrammer: '',
  overallStatus: '',
};

export type GanttScale = 'days' | 'weeks';

export interface DashboardStats {
  total: number;
  completed: number;
  delayed: number;
  inProgress: number;
  upcomingMachining: number;
}

export interface GanttStageBar {
  stage: ProcessKey;
  kind: 'planned' | 'actual';
  lane: number;
  start: Date;
  end: Date;
  processDelayed: boolean;
}

export interface GanttRow {
  item: ScheduleItem;
  label: string;
  isDelayed: boolean;
  delayedProcesses: ProcessKey[];
  bars: GanttStageBar[];
}
