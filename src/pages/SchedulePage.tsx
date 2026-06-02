import { useMemo, useState } from 'react';
import { CamProgrammerPlanningTable } from '../components/CamProgrammerPlanningTable';
import { Dashboard } from '../components/Dashboard';
import { GanttChart } from '../components/GanttChart';
import { ScheduleFiltersBar } from '../components/ScheduleFilters';
import { ScheduleForm } from '../components/ScheduleForm';
import { ScheduleTable } from '../components/ScheduleTable';
import { useHolidays } from '../context/HolidaysContext';
import { useSchedule } from '../hooks/useSchedule';
import { getUniqueCamProgrammers } from '../utils/camPlanning';
import {
  EMPTY_FILTERS,
  type GanttScale,
  type ScheduleFilters,
  type ScheduleItem,
} from '../types/schedule';
import { applyFilters, computeDashboardStats } from '../utils/scheduleLogic';

type ViewTab = 'table' | 'gantt';
type PlannerTab = 'master' | `cam:${string}`;

export function SchedulePage() {
  const { holidayDates } = useHolidays();
  const {
    items,
    ready,
    addItem,
    updateItem,
    updateCamPlanning,
    replanCamProgrammerInQueue,
    deleteItem,
  } = useSchedule();
  const [filters, setFilters] = useState<ScheduleFilters>(EMPTY_FILTERS);
  const [plannerTab, setPlannerTab] = useState<PlannerTab>('master');
  const [viewTab, setViewTab] = useState<ViewTab>('table');
  const [ganttScale, setGanttScale] = useState<GanttScale>('days');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ScheduleItem | null>(null);

  const camProgrammers = useMemo(() => getUniqueCamProgrammers(items), [items]);
  const activeCamName =
    plannerTab.startsWith('cam:') ? plannerTab.slice(4) : null;

  const filtered = useMemo(() => applyFilters(items, filters), [items, filters]);
  const stats = useMemo(
    () => computeDashboardStats(items, holidayDates),
    [items, holidayDates],
  );

  const openCreate = () => {
    setEditing(null);
    setShowForm(true);
  };

  const openEdit = (item: ScheduleItem) => {
    setEditing(item);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
  };

  const handleSubmit = (data: Parameters<typeof addItem>[0]) => {
    if (editing) {
      updateItem(editing.id, data, {
        replanCam: Boolean(data.camProgrammer.trim() && data.camPriority > 0),
      });
    } else {
      addItem(data);
    }
    closeForm();
  };

  if (!ready) {
    return <p className="loading">Loading schedule…</p>;
  }

  return (
    <div className="schedule-page">
      <header className="page-header">
        <div>
          <h2>Project Schedule Tracker</h2>
          <p className="page-header__desc">
            Master schedule for all parts. CAM Programmer tabs auto-plan NCP and
            machining by priority (working days only).
          </p>
        </div>
        {plannerTab === 'master' && (
          <button type="button" className="btn btn--primary" onClick={openCreate}>
            + Add item
          </button>
        )}
      </header>

      <Dashboard stats={stats} />

      <div className="planner-tabs" role="tablist" aria-label="Schedule planner">
        <button
          type="button"
          role="tab"
          aria-selected={plannerTab === 'master'}
          className={plannerTab === 'master' ? 'active' : ''}
          onClick={() => setPlannerTab('master')}
        >
          Master Schedule
        </button>
        {camProgrammers.map((name) => {
          const tabId = `cam:${name}` as PlannerTab;
          return (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={plannerTab === tabId}
              className={plannerTab === tabId ? 'active' : ''}
              onClick={() => setPlannerTab(tabId)}
            >
              {name}
            </button>
          );
        })}
      </div>

      {plannerTab === 'master' && (
        <>
          <ScheduleFiltersBar
            filters={filters}
            onChange={setFilters}
            onClear={() => setFilters(EMPTY_FILTERS)}
          />

          <div className="view-tabs" role="tablist" aria-label="Schedule views">
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'table'}
              className={viewTab === 'table' ? 'active' : ''}
              onClick={() => setViewTab('table')}
            >
              Table view
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'gantt'}
              className={viewTab === 'gantt' ? 'active' : ''}
              onClick={() => setViewTab('gantt')}
            >
              Gantt chart
            </button>
          </div>

          {viewTab === 'gantt' && (
            <div className="gantt-controls">
              <span className="gantt-controls__label">Timeline scale:</span>
              <div className="segmented" role="group" aria-label="Gantt scale">
                <button
                  type="button"
                  className={ganttScale === 'days' ? 'active' : ''}
                  onClick={() => setGanttScale('days')}
                >
                  By days
                </button>
                <button
                  type="button"
                  className={ganttScale === 'weeks' ? 'active' : ''}
                  onClick={() => setGanttScale('weeks')}
                >
                  By weeks
                </button>
              </div>
              <span className="gantt-controls__count">
                Showing {filtered.length} of {items.length} items
              </span>
            </div>
          )}
        </>
      )}

      {showForm && (
        <div className="modal-backdrop" role="presentation" onClick={closeForm}>
          <div
            className="modal modal--wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-form-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="schedule-form-title">
              {editing ? 'Edit schedule item' : 'New schedule item'}
            </h3>
            <ScheduleForm
              initial={editing}
              onSubmit={handleSubmit}
              onCancel={closeForm}
            />
          </div>
        </div>
      )}

      {plannerTab === 'master' ? (
        viewTab === 'table' ? (
          <ScheduleTable
            items={filtered}
            onEdit={openEdit}
            onDelete={deleteItem}
            onUpdateItem={(id, data) =>
              updateItem(id, data, {
                replanCam: Boolean(
                  data.camProgrammer.trim() && data.camPriority > 0,
                ),
              })
            }
          />
        ) : (
          <GanttChart items={filtered} scale={ganttScale} />
        )
      ) : activeCamName ? (
        <CamProgrammerPlanningTable
          camProgrammer={activeCamName}
          items={items}
          onUpdateCamPlanning={updateCamPlanning}
          onReplanQueue={() => replanCamProgrammerInQueue(activeCamName)}
        />
      ) : null}
    </div>
  );
}
