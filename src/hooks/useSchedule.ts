import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useHolidays } from '../context/HolidaysContext';
import type { ScheduleFormData, ScheduleItem } from '../types/schedule';
import { autoPlanCamProgrammerQueue } from '../utils/camPlanning';
import { migrateLegacyItem, normalizeScheduleItem } from '../utils/processTiming';

const STORAGE_KEY = 'pdc-schedule-items';

function loadRawItems(): unknown[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistItems(items: ScheduleItem[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function createId(): string {
  return crypto.randomUUID();
}

const SEED_ITEMS: ScheduleFormData[] = [
  {
    projectCode: 'PRJ-2401',
    partNumber: 'PN-10042',
    partDescription: 'Bracket assembly – LH',
    fixtureDesigner: 'Alex Chen',
    camProgrammer: 'Jordan Lee',
    camPriority: 1,
    processes: {
      fixture: {
        planStart: '2026-05-01',
        durationDays: 15,
        planFinish: '',
        actualStart: '2026-05-02',
        actualFinish: '2026-05-14',
      },
      ncp: {
        planStart: '2026-05-15',
        durationDays: 8,
        planFinish: '',
        actualStart: '2026-05-16',
        actualFinish: '',
      },
      machining: {
        planStart: '2026-06-02',
        durationDays: 1,
        planFinish: '',
        actualStart: '',
        actualFinish: '',
      },
    },
  },
  {
    projectCode: 'PRJ-2402',
    partNumber: 'PN-20018',
    partDescription: 'Housing cover',
    fixtureDesigner: 'Maria Santos',
    camProgrammer: 'Sam Patel',
    camPriority: 1,
    processes: {
      fixture: {
        planStart: '2026-04-28',
        durationDays: 13,
        planFinish: '',
        actualStart: '2026-04-28',
        actualFinish: '2026-05-10',
      },
      ncp: {
        planStart: '2026-05-11',
        durationDays: 8,
        planFinish: '',
        actualStart: '2026-05-11',
        actualFinish: '',
      },
      machining: {
        planStart: '2026-05-28',
        durationDays: 1,
        planFinish: '',
        actualStart: '',
        actualFinish: '',
      },
    },
  },
  {
    projectCode: 'PRJ-2398',
    partNumber: 'PN-08831',
    partDescription: 'Mount plate',
    fixtureDesigner: 'Alex Chen',
    camProgrammer: 'Jordan Lee',
    camPriority: 2,
    processes: {
      fixture: {
        planStart: '2026-04-08',
        durationDays: 13,
        planFinish: '',
        actualStart: '2026-04-08',
        actualFinish: '2026-04-20',
      },
      ncp: {
        planStart: '2026-04-21',
        durationDays: 8,
        planFinish: '',
        actualStart: '2026-04-21',
        actualFinish: '2026-04-28',
      },
      machining: {
        planStart: '2026-05-05',
        durationDays: 1,
        planFinish: '',
        actualStart: '2026-05-05',
        actualFinish: '2026-05-05',
      },
    },
  },
];

function seedItems(holidayDates: Set<string>): ScheduleItem[] {
  const now = new Date().toISOString();
  let items = SEED_ITEMS.map((data) =>
    normalizeScheduleItem(
      { ...data, id: createId(), createdAt: now, updatedAt: now },
      holidayDates,
    ),
  );
  for (const name of ['Jordan Lee', 'Sam Patel']) {
    items = autoPlanCamProgrammerQueue(items, name, holidayDates);
  }
  return items;
}

export function useSchedule() {
  const { holidayDates, ready: holidaysReady } = useHolidays();
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [ready, setReady] = useState(false);
  const initialized = useRef(false);

  const holidayKey = useMemo(
    () => [...holidayDates].sort().join('|'),
    [holidayDates],
  );

  useEffect(() => {
    if (!holidaysReady) return;

    if (!initialized.current) {
      const raw = loadRawItems();
      const loaded = raw.length
        ? raw.map((item) =>
            normalizeScheduleItem(
              migrateLegacyItem(item as Record<string, unknown>, holidayDates),
              holidayDates,
            ),
          )
        : seedItems(holidayDates);
      setItems(loaded);
      initialized.current = true;
      setReady(true);
      return;
    }

    setItems((prev) =>
      prev.map((item) => normalizeScheduleItem(item, holidayDates)),
    );
  }, [holidaysReady, holidayKey, holidayDates]);

  useEffect(() => {
    if (ready) persistItems(items);
  }, [items, ready]);

  const replanCamProgrammerInQueue = useCallback(
    (camProgrammer: string) => {
      setItems((prev) =>
        autoPlanCamProgrammerQueue(prev, camProgrammer, holidayDates),
      );
    },
    [holidayDates],
  );

  const addItem = useCallback(
    (data: ScheduleFormData) => {
      const now = new Date().toISOString();
      const item = normalizeScheduleItem(
        { ...data, id: createId(), createdAt: now, updatedAt: now },
        holidayDates,
      );
      setItems((prev) => {
        let next = [...prev, item];
        if (item.camProgrammer.trim() && item.camPriority > 0) {
          next = autoPlanCamProgrammerQueue(
            next,
            item.camProgrammer,
            holidayDates,
          );
        }
        return next;
      });
    },
    [holidayDates],
  );

  const updateItem = useCallback(
    (id: string, data: ScheduleFormData, options?: { replanCam?: boolean }) => {
      setItems((prev) => {
        let next = prev.map((item) =>
          item.id === id
            ? normalizeScheduleItem(
                {
                  ...item,
                  ...data,
                  id: item.id,
                  createdAt: item.createdAt,
                  updatedAt: new Date().toISOString(),
                },
                holidayDates,
              )
            : item,
        );
        if (options?.replanCam) {
          const updated = next.find((i) => i.id === id);
          const cam = updated?.camProgrammer.trim();
          if (cam) {
            next = autoPlanCamProgrammerQueue(next, cam, holidayDates);
          }
        }
        return next;
      });
    },
    [holidayDates],
  );

  const updateCamPlanning = useCallback(
    (
      id: string,
      patch: {
        camPriority?: number;
        ncp?: Partial<ScheduleItem['processes']['ncp']>;
        machining?: Partial<ScheduleItem['processes']['machining']>;
      },
      options: { replanQueue: boolean },
    ) => {
      setItems((prev) => {
        const target = prev.find((i) => i.id === id);
        if (!target) return prev;

        const cam = target.camProgrammer.trim();
        let next = prev.map((item) => {
          if (item.id !== id) return item;
          return normalizeScheduleItem(
            {
              ...item,
              camPriority: patch.camPriority ?? item.camPriority,
              processes: {
                ...item.processes,
                ncp: { ...item.processes.ncp, ...patch.ncp },
                machining: { ...item.processes.machining, ...patch.machining },
              },
              updatedAt: new Date().toISOString(),
            },
            holidayDates,
          );
        });

        if (options.replanQueue && cam) {
          next = autoPlanCamProgrammerQueue(next, cam, holidayDates);
        }
        return next;
      });
    },
    [holidayDates],
  );

  const deleteItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return {
    items,
    ready: ready && holidaysReady,
    addItem,
    updateItem,
    updateCamPlanning,
    replanCamProgrammerInQueue,
    deleteItem,
  };
}
