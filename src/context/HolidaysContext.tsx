import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { PublicHoliday, PublicHolidayFormData } from '../types/holiday';
import { buildHolidayDateSet } from '../utils/workingDays';

const STORAGE_KEY = 'pdc-public-holidays';

interface HolidaysContextValue {
  holidays: PublicHoliday[];
  holidayDates: Set<string>;
  ready: boolean;
  addHoliday: (data: PublicHolidayFormData) => void;
  updateHoliday: (id: string, data: PublicHolidayFormData) => void;
  deleteHoliday: (id: string) => void;
}

const HolidaysContext = createContext<HolidaysContextValue | null>(null);

function loadHolidays(): PublicHoliday[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PublicHoliday[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistHolidays(holidays: PublicHoliday[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(holidays));
}

function createId(): string {
  return crypto.randomUUID();
}

export function HolidaysProvider({ children }: { children: ReactNode }) {
  const [holidays, setHolidays] = useState<PublicHoliday[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setHolidays(loadHolidays());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) persistHolidays(holidays);
  }, [holidays, ready]);

  const holidayDates = useMemo(() => buildHolidayDateSet(holidays), [holidays]);

  const addHoliday = useCallback((data: PublicHolidayFormData) => {
    const now = new Date().toISOString();
    setHolidays((prev) => [
      ...prev,
      {
        id: createId(),
        date: data.date,
        name: data.name,
        createdAt: now,
        updatedAt: now,
      },
    ]);
  }, []);

  const updateHoliday = useCallback((id: string, data: PublicHolidayFormData) => {
    setHolidays((prev) =>
      prev.map((h) =>
        h.id === id ? { ...h, ...data, updatedAt: new Date().toISOString() } : h,
      ),
    );
  }, []);

  const deleteHoliday = useCallback((id: string) => {
    setHolidays((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      holidays,
      holidayDates,
      ready,
      addHoliday,
      updateHoliday,
      deleteHoliday,
    }),
    [holidays, holidayDates, ready, addHoliday, updateHoliday, deleteHoliday],
  );

  return (
    <HolidaysContext.Provider value={value}>{children}</HolidaysContext.Provider>
  );
}

export function useHolidays(): HolidaysContextValue {
  const ctx = useContext(HolidaysContext);
  if (!ctx) {
    throw new Error('useHolidays must be used within HolidaysProvider');
  }
  return ctx;
}
