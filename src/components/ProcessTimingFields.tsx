import { useHolidays } from '../context/HolidaysContext';
import type { ProcessKey, ProcessTiming } from '../types/schedule';
import { PROCESS_LABELS } from '../types/schedule';
import { calculatePlanFinish } from '../utils/processTiming';
import { ValidatedDateInput } from './ValidatedDateInput';

interface ProcessTimingFieldsProps {
  processKey: ProcessKey;
  value: ProcessTiming;
  onChange: (value: ProcessTiming) => void;
}

function formatDisplayDate(value: string): string {
  if (!value) return '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  });
}

export function ProcessTimingFields({
  processKey,
  value,
  onChange,
}: ProcessTimingFieldsProps) {
  const { holidayDates } = useHolidays();
  const planFinish = calculatePlanFinish(
    value.planStart,
    value.durationDays,
    holidayDates,
  );

  const update = (patch: Partial<ProcessTiming>) => {
    const next = { ...value, ...patch };
    onChange({
      ...next,
      planFinish: calculatePlanFinish(
        next.planStart,
        next.durationDays,
        holidayDates,
      ),
    });
  };

  return (
    <fieldset className="process-fieldset">
      <legend>{PROCESS_LABELS[processKey]}</legend>
      <div className="process-fieldset__grid">
        <label className="field">
          <span>Plan Start</span>
          <ValidatedDateInput
            value={value.planStart}
            onChange={(v) => update({ planStart: v })}
          />
        </label>
        <label className="field">
          <span>Duration (working days)</span>
          <input
            type="number"
            min={0}
            step={1}
            value={value.durationDays || ''}
            onChange={(e) =>
              update({ durationDays: Math.max(0, parseInt(e.target.value, 10) || 0) })
            }
          />
        </label>
        <label className="field">
          <span>Plan Finish</span>
          <input
            type="text"
            readOnly
            className="field--readonly"
            value={formatDisplayDate(planFinish)}
            title="Auto-calculated (excludes weekends and public holidays)"
          />
        </label>
        <label className="field">
          <span>Actual Start</span>
          <ValidatedDateInput
            value={value.actualStart}
            onChange={(v) => update({ actualStart: v })}
          />
        </label>
        <label className="field">
          <span>Actual Finish</span>
          <ValidatedDateInput
            value={value.actualFinish}
            onChange={(v) => update({ actualFinish: v })}
          />
        </label>
      </div>
    </fieldset>
  );
}
