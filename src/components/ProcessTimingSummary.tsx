import { useHolidays } from '../context/HolidaysContext';
import {
  PROCESS_KEYS,
  PROCESS_LABELS,
  type ScheduleProcesses,
} from '../types/schedule';
import { isProcessDelayed, withCalculatedPlanFinish } from '../utils/processTiming';

function formatDate(value: string): string {
  if (!value) return '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    weekday: 'short',
  });
}

interface ProcessTimingSummaryProps {
  processes: ScheduleProcesses;
}

export function ProcessTimingSummary({ processes }: ProcessTimingSummaryProps) {
  const { holidayDates } = useHolidays();

  return (
    <div className="timing-summary">
      {PROCESS_KEYS.map((key) => {
        const p = withCalculatedPlanFinish(processes[key], holidayDates);
        const delayed = isProcessDelayed(p, holidayDates);
        return (
          <div
            key={key}
            className={`timing-card${delayed ? ' timing-card--delayed' : ''}`}
          >
            <h4>
              {PROCESS_LABELS[key]}
              {delayed && <span className="timing-card__late">Delayed</span>}
            </h4>
            <dl className="timing-card__dl">
              <div>
                <dt>Plan start</dt>
                <dd>{formatDate(p.planStart)}</dd>
              </div>
              <div>
                <dt>Duration</dt>
                <dd>{p.durationDays ? `${p.durationDays} working days` : '—'}</dd>
              </div>
              <div>
                <dt>Plan finish</dt>
                <dd>{formatDate(p.planFinish)}</dd>
              </div>
              <div>
                <dt>Actual start</dt>
                <dd>{formatDate(p.actualStart)}</dd>
              </div>
              <div>
                <dt>Actual finish</dt>
                <dd>{formatDate(p.actualFinish)}</dd>
              </div>
            </dl>
          </div>
        );
      })}
    </div>
  );
}
