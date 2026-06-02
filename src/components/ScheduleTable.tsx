import { Fragment, useState } from 'react';
import type { ProcessKey, ScheduleItem } from '../types/schedule';
import { statusBadgeClass } from '../utils/scheduleLogic';
import { useHolidays } from '../context/HolidaysContext';
import { withCalculatedPlanFinish } from '../utils/processTiming';
import { ProcessTimingSummary } from './ProcessTimingSummary';
import { ValidatedDateInput } from './ValidatedDateInput';
import type { ScheduleFormData } from '../types/schedule';

interface ScheduleTableProps {
  items: ScheduleItem[];
  onEdit: (item: ScheduleItem) => void;
  onDelete: (id: string) => void;
  onUpdateItem: (id: string, data: ScheduleFormData) => void;
}

function formatDisplayDate(value: string): string {
  if (!value) return '—';
  const d = new Date(`${value}T00:00:00`);
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function itemToFormData(item: ScheduleItem): ScheduleFormData {
  return {
    projectCode: item.projectCode,
    partNumber: item.partNumber,
    partDescription: item.partDescription,
    fixtureDesigner: item.fixtureDesigner,
    camProgrammer: item.camProgrammer,
    camPriority: item.camPriority ?? 0,
    processes: item.processes,
  };
}

interface FinishCellsProps {
  planFinish: string;
  actualFinish: string;
  planLabel: string;
  actualLabel: string;
  onActualFinishChange: (value: string) => void;
}

function FinishCells({
  planFinish,
  actualFinish,
  planLabel,
  actualLabel,
  onActualFinishChange,
}: FinishCellsProps) {
  return (
    <>
      <td data-label={planLabel} className="finish-cell finish-cell--plan">
        <span className="plan-finish-readonly" title="Auto-calculated">
          {formatDisplayDate(planFinish)}
        </span>
      </td>
      <td data-label={actualLabel} className="finish-cell finish-cell--actual">
        <ValidatedDateInput
          className="table-date-input"
          value={actualFinish}
          onChange={onActualFinishChange}
          aria-label={actualLabel}
        />
      </td>
    </>
  );
}

const COL_COUNT = 14;

export function ScheduleTable({ items, onEdit, onDelete, onUpdateItem }: ScheduleTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { holidayDates } = useHolidays();

  const patchActualFinish = (
    item: ScheduleItem,
    processKey: ProcessKey,
    actualFinish: string,
  ) => {
    onUpdateItem(item.id, {
      ...itemToFormData(item),
      processes: {
        ...item.processes,
        [processKey]: {
          ...item.processes[processKey],
          actualFinish,
        },
      },
    });
  };

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <p>No schedule items match your filters.</p>
        <p className="empty-state__hint">Add a new item or clear filters to see more.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap table-wrap--wide">
      <table className="data-table data-table--schedule">
        <thead>
          <tr>
            <th aria-label="Expand" />
            <th>Project</th>
            <th>Part #</th>
            <th>Description</th>
            <th>Fixture Designer</th>
            <th>CAM Programmer</th>
            <th>Fixture Plan Finish</th>
            <th>Fixture Actual Finish</th>
            <th>NCP Plan Finish</th>
            <th>NCP Actual Finish</th>
            <th>Machining Plan Finish</th>
            <th>Machining Actual Finish</th>
            <th>Status</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const expanded = expandedId === item.id;
            const f = withCalculatedPlanFinish(item.processes.fixture, holidayDates);
            const n = withCalculatedPlanFinish(item.processes.ncp, holidayDates);
            const m = withCalculatedPlanFinish(item.processes.machining, holidayDates);

            return (
              <Fragment key={item.id}>
                <tr className={item.overallStatus === 'Delayed' ? 'row--delayed' : undefined}>
                  <td>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm expand-btn"
                      aria-expanded={expanded}
                      onClick={() => setExpandedId(expanded ? null : item.id)}
                    >
                      {expanded ? '▼' : '▶'}
                    </button>
                  </td>
                  <td data-label="Project">{item.projectCode}</td>
                  <td data-label="Part #">{item.partNumber}</td>
                  <td data-label="Description">{item.partDescription || '—'}</td>
                  <td data-label="Fixture Designer">{item.fixtureDesigner || '—'}</td>
                  <td data-label="CAM Programmer">{item.camProgrammer || '—'}</td>
                  <FinishCells
                    planFinish={f.planFinish}
                    actualFinish={item.processes.fixture.actualFinish}
                    planLabel="Fixture Design Plan Finish"
                    actualLabel="Fixture Design Actual Finish"
                    onActualFinishChange={(v) => patchActualFinish(item, 'fixture', v)}
                  />
                  <FinishCells
                    planFinish={n.planFinish}
                    actualFinish={item.processes.ncp.actualFinish}
                    planLabel="NCP Plan Finish"
                    actualLabel="NCP Actual Finish"
                    onActualFinishChange={(v) => patchActualFinish(item, 'ncp', v)}
                  />
                  <FinishCells
                    planFinish={m.planFinish}
                    actualFinish={item.processes.machining.actualFinish}
                    planLabel="Machining Plan Finish"
                    actualLabel="Machining Actual Finish"
                    onActualFinishChange={(v) => patchActualFinish(item, 'machining', v)}
                  />
                  <td data-label="Status">
                    <span className={statusBadgeClass(item.overallStatus)}>
                      {item.overallStatus}
                    </span>
                  </td>
                  <td className="actions-cell" data-label="Actions">
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => onEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete ${item.projectCode} / ${item.partNumber}?`,
                          )
                        ) {
                          onDelete(item.id);
                        }
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
                {expanded && (
                  <tr className="row-detail">
                    <td colSpan={COL_COUNT}>
                      <ProcessTimingSummary processes={item.processes} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
