import { useEffect, useMemo, useState } from 'react';
import type { ProcessKey, ScheduleFormData, ScheduleItem } from '../types/schedule';
import { ProcessTimingFields } from './ProcessTimingFields';
import { useHolidays } from '../context/HolidaysContext';
import { deriveOverallStatus, emptyProcesses } from '../utils/processTiming';

interface ScheduleFormProps {
  initial?: ScheduleItem | null;
  onSubmit: (data: ScheduleFormData) => void;
  onCancel: () => void;
}

const EMPTY: ScheduleFormData = {
  projectCode: '',
  partNumber: '',
  partDescription: '',
  fixtureDesigner: '',
  camProgrammer: '',
  camPriority: 0,
  processes: emptyProcesses(),
};

export function ScheduleForm({ initial, onSubmit, onCancel }: ScheduleFormProps) {
  const [form, setForm] = useState<ScheduleFormData>(EMPTY);
  const { holidayDates } = useHolidays();

  useEffect(() => {
    if (initial) {
      setForm({
        projectCode: initial.projectCode,
        partNumber: initial.partNumber,
        partDescription: initial.partDescription,
        fixtureDesigner: initial.fixtureDesigner,
        camProgrammer: initial.camProgrammer,
        camPriority: initial.camPriority ?? 0,
        processes: initial.processes,
      });
    } else {
      setForm(EMPTY);
    }
  }, [initial]);

  const computedStatus = useMemo(
    () => deriveOverallStatus(form.processes, holidayDates),
    [form.processes, holidayDates],
  );

  const update = <K extends keyof ScheduleFormData>(
    key: K,
    value: ScheduleFormData[K],
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  const updateProcess = (key: ProcessKey, value: ScheduleFormData['processes'][ProcessKey]) => {
    setForm((prev) => ({
      ...prev,
      processes: { ...prev.processes, [key]: value },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form className="schedule-form" onSubmit={handleSubmit}>
      <div className="schedule-form__grid">
        <label className="field">
          <span>Project Code *</span>
          <input
            required
            value={form.projectCode}
            onChange={(e) => update('projectCode', e.target.value)}
          />
        </label>
        <label className="field">
          <span>Part Number *</span>
          <input
            required
            value={form.partNumber}
            onChange={(e) => update('partNumber', e.target.value)}
          />
        </label>
        <label className="field field--full">
          <span>Part Description</span>
          <input
            value={form.partDescription}
            onChange={(e) => update('partDescription', e.target.value)}
          />
        </label>
        <label className="field">
          <span>Fixture Designer</span>
          <input
            value={form.fixtureDesigner}
            onChange={(e) => update('fixtureDesigner', e.target.value)}
          />
        </label>
        <label className="field">
          <span>CAM Programmer</span>
          <input
            value={form.camProgrammer}
            onChange={(e) => update('camProgrammer', e.target.value)}
          />
        </label>
        <label className="field">
          <span>CAM Priority (0 = not in queue)</span>
          <input
            type="number"
            min={0}
            step={1}
            value={form.camPriority || ''}
            onChange={(e) =>
              update('camPriority', Math.max(0, parseInt(e.target.value, 10) || 0))
            }
          />
        </label>
        <label className="field">
          <span>Overall Status</span>
          <input
            type="text"
            readOnly
            className="field--readonly"
            value={computedStatus}
            title="Calculated from process dates"
          />
        </label>
      </div>

      <div className="schedule-form__processes">
        <h4 className="schedule-form__processes-title">Process schedule</h4>
        <ProcessTimingFields
          processKey="fixture"
          value={form.processes.fixture}
          onChange={(v) => updateProcess('fixture', v)}
        />
        <ProcessTimingFields
          processKey="ncp"
          value={form.processes.ncp}
          onChange={(v) => updateProcess('ncp', v)}
        />
        <ProcessTimingFields
          processKey="machining"
          value={form.processes.machining}
          onChange={(v) => updateProcess('machining', v)}
        />
      </div>

      <div className="schedule-form__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary">
          {initial ? 'Save changes' : 'Add schedule item'}
        </button>
      </div>
    </form>
  );
}
