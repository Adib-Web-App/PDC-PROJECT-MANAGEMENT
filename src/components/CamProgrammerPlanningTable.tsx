import { useMemo } from 'react';
import type { ScheduleItem } from '../types/schedule';
import { useHolidays } from '../context/HolidaysContext';
import { sortByCamPriority } from '../utils/camPlanning';
import { statusBadgeClass } from '../utils/scheduleLogic';
import { withCalculatedPlanFinish } from '../utils/processTiming';
import { ValidatedDateInput } from './ValidatedDateInput';

interface CamProgrammerPlanningTableProps {
  camProgrammer: string;
  items: ScheduleItem[];
  onUpdateCamPlanning: (
    id: string,
    patch: {
      camPriority?: number;
      ncp?: Partial<ScheduleItem['processes']['ncp']>;
      machining?: Partial<ScheduleItem['processes']['machining']>;
    },
    options: { replanQueue: boolean },
  ) => void;
  onReplanQueue: () => void;
}

function formatDisplayDate(value: string): string {
  if (!value) return '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function CamProgrammerPlanningTable({
  camProgrammer,
  items,
  onUpdateCamPlanning,
  onReplanQueue,
}: CamProgrammerPlanningTableProps) {
  const { holidayDates } = useHolidays();

  const programmerItems = useMemo(
    () =>
      sortByCamPriority(
        items.filter((i) => i.camProgrammer.trim() === camProgrammer.trim()),
      ),
    [items, camProgrammer],
  );

  if (programmerItems.length === 0) {
    return (
      <div className="empty-state">
        <p>No parts assigned to {camProgrammer}.</p>
        <p className="empty-state__hint">
          Assign a CAM Programmer on the Master Schedule tab.
        </p>
      </div>
    );
  }

  const renderNcpCells = (item: ScheduleItem) => {
    const p = withCalculatedPlanFinish(item.processes.ncp, holidayDates);
    return (
      <>
        <td data-label="NCP Plan Start" className="finish-cell finish-cell--plan">
          <span className="plan-finish-readonly">{formatDisplayDate(p.planStart)}</span>
        </td>
        <td data-label="NCP Duration">
          <input
            type="number"
            min={0}
            step={1}
            className="table-number-input"
            value={item.processes.ncp.durationDays || ''}
            onChange={(e) => {
              const durationDays = Math.max(0, parseInt(e.target.value, 10) || 0);
              onUpdateCamPlanning(
                item.id,
                { ncp: { durationDays } },
                { replanQueue: item.camPriority > 0 },
              );
            }}
          />
        </td>
        <td data-label="NCP Plan Finish" className="finish-cell finish-cell--plan">
          <span className="plan-finish-readonly">{formatDisplayDate(p.planFinish)}</span>
        </td>
        <td data-label="NCP Actual Start">
          <ValidatedDateInput
            className="table-date-input"
            value={item.processes.ncp.actualStart}
            onChange={(v) =>
              onUpdateCamPlanning(item.id, { ncp: { actualStart: v } }, { replanQueue: false })
            }
          />
        </td>
        <td data-label="NCP Actual Finish">
          <ValidatedDateInput
            className="table-date-input"
            value={item.processes.ncp.actualFinish}
            onChange={(v) =>
              onUpdateCamPlanning(item.id, { ncp: { actualFinish: v } }, { replanQueue: false })
            }
          />
        </td>
      </>
    );
  };

  const renderMachiningCells = (item: ScheduleItem) => {
    const p = withCalculatedPlanFinish(item.processes.machining, holidayDates);
    return (
      <>
        <td data-label="Machining Plan Start" className="finish-cell finish-cell--plan">
          <span className="plan-finish-readonly">{formatDisplayDate(p.planStart)}</span>
        </td>
        <td data-label="Machining Duration">
          <input
            type="number"
            min={0}
            step={1}
            className="table-number-input"
            value={item.processes.machining.durationDays || ''}
            onChange={(e) => {
              const durationDays = Math.max(0, parseInt(e.target.value, 10) || 0);
              onUpdateCamPlanning(
                item.id,
                { machining: { durationDays } },
                { replanQueue: item.camPriority > 0 },
              );
            }}
          />
        </td>
        <td data-label="Machining Plan Finish" className="finish-cell finish-cell--plan">
          <span className="plan-finish-readonly">{formatDisplayDate(p.planFinish)}</span>
        </td>
        <td data-label="Machining Actual Start">
          <ValidatedDateInput
            className="table-date-input"
            value={item.processes.machining.actualStart}
            onChange={(v) =>
              onUpdateCamPlanning(
                item.id,
                { machining: { actualStart: v } },
                { replanQueue: false },
              )
            }
          />
        </td>
        <td data-label="Machining Actual Finish">
          <ValidatedDateInput
            className="table-date-input"
            value={item.processes.machining.actualFinish}
            onChange={(v) =>
              onUpdateCamPlanning(
                item.id,
                { machining: { actualFinish: v } },
                { replanQueue: false },
              )
            }
          />
        </td>
      </>
    );
  };

  return (
    <div className="cam-planning">
      <div className="cam-planning__toolbar">
        <p className="cam-planning__hint">
          Set priority (1 = first). NCP and machining plan dates auto-chain by priority,
          excluding weekends and public holidays.
        </p>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onReplanQueue}>
          Re-plan queue
        </button>
      </div>

      <div className="table-wrap table-wrap--wide">
        <table className="data-table data-table--cam">
          <thead>
            <tr>
              <th>Priority</th>
              <th>Project</th>
              <th>Part #</th>
              <th>Description</th>
              <th>CAM Programmer</th>
              <th>NCP Plan Start</th>
              <th>NCP Duration</th>
              <th>NCP Plan Finish</th>
              <th>NCP Actual Start</th>
              <th>NCP Actual Finish</th>
              <th>Machining Plan Start</th>
              <th>Machining Duration</th>
              <th>Machining Plan Finish</th>
              <th>Machining Actual Start</th>
              <th>Machining Actual Finish</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {programmerItems.map((item) => (
              <tr
                key={item.id}
                className={item.overallStatus === 'Delayed' ? 'row--delayed' : undefined}
              >
                <td data-label="Priority">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    className="table-number-input table-number-input--priority"
                    value={item.camPriority || ''}
                    placeholder="—"
                    onChange={(e) => {
                      const camPriority = Math.max(
                        0,
                        parseInt(e.target.value, 10) || 0,
                      );
                      onUpdateCamPlanning(
                        item.id,
                        { camPriority },
                        { replanQueue: camPriority > 0 },
                      );
                    }}
                  />
                </td>
                <td data-label="Project">{item.projectCode}</td>
                <td data-label="Part #">{item.partNumber}</td>
                <td data-label="Description">{item.partDescription || '—'}</td>
                <td data-label="CAM Programmer">{item.camProgrammer}</td>
                {renderNcpCells(item)}
                {renderMachiningCells(item)}
                <td data-label="Status">
                  <span className={statusBadgeClass(item.overallStatus)}>
                    {item.overallStatus}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
