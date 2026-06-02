import { useMemo } from 'react';
import { useHolidays } from '../context/HolidaysContext';
import type { GanttScale, ScheduleItem } from '../types/schedule';
import { PROCESS_LABELS } from '../types/schedule';
import {
  addDays,
  buildGanttRows,
  daysBetween,
  generateDayColumns,
  generateWeekColumns,
  getGanttRange,
  startOfDay,
  startOfWeek,
} from '../utils/scheduleLogic';

interface GanttChartProps {
  items: ScheduleItem[];
  scale: GanttScale;
}

const STAGE_STYLES: Record<string, string> = {
  fixture: 'gantt-bar--fixture',
  ncp: 'gantt-bar--ncp',
  machining: 'gantt-bar--machining',
};

const LANE_HEIGHT = 22;
const LANE_GAP = 2;

function formatHeader(date: Date, scale: GanttScale): string {
  if (scale === 'weeks') {
    const end = addDays(date, 6);
    return `${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
  }
  return date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function GanttChart({ items, scale }: GanttChartProps) {
  const { holidayDates } = useHolidays();

  const { rows, columns, rangeStart, todayOffset, colWidth, rowHeight } = useMemo(() => {
    const ganttRows = buildGanttRows(items, holidayDates);
    const { start, end } = getGanttRange(ganttRows);
    const cols =
      scale === 'days' ? generateDayColumns(start, end) : generateWeekColumns(start, end);
    const today = startOfDay(new Date());
    const rangeStartDate = scale === 'days' ? start : startOfWeek(start);

    let todayOffsetPx: number | null = null;
    if (scale === 'days') {
      const offset = daysBetween(rangeStartDate, today);
      if (offset >= 0 && offset <= daysBetween(rangeStartDate, end)) {
        todayOffsetPx = offset;
      }
    }

    return {
      rows: ganttRows,
      columns: cols,
      rangeStart: rangeStartDate,
      todayOffset: todayOffsetPx,
      colWidth: scale === 'days' ? 36 : 72,
      rowHeight: 3 * (LANE_HEIGHT + LANE_GAP) + 8,
    };
  }, [items, scale, holidayDates]);

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <p>No items to display on the Gantt chart.</p>
      </div>
    );
  }

  const timelineWidth = columns.length * colWidth;

  const barPosition = (barStart: Date, barEnd: Date) => {
    const start = startOfDay(barStart);
    const end = startOfDay(barEnd);

    if (scale === 'days') {
      const left = daysBetween(rangeStart, start) * colWidth;
      const span = Math.max(daysBetween(start, end) + 1, 1);
      return { left, width: span * colWidth - 4 };
    }

    const weekStart = startOfWeek(rangeStart);
    const left =
      Math.floor(daysBetween(weekStart, startOfWeek(start)) / 7) * colWidth +
      ((daysBetween(startOfWeek(start), start) / 7) * colWidth) / 2;
    const endWeek = startOfWeek(end);
    const startWeek = startOfWeek(start);
    const weekSpan = Math.max(
      Math.floor(daysBetween(startWeek, endWeek) / 7) + 1,
      1,
    );
    const width =
      weekSpan * colWidth -
      (barStart.getTime() === barEnd.getTime() ? colWidth * 0.55 : 4);
    return { left: Math.max(left, 0), width: Math.max(width, 8) };
  };

  const barTop = (lane: number, kind: 'planned' | 'actual') => {
    const base = 4 + lane * (LANE_HEIGHT + LANE_GAP);
    return kind === 'planned' ? base : base + 10;
  };

  const barHeight = (kind: 'planned' | 'actual') => (kind === 'planned' ? 10 : 8);

  return (
    <div className="gantt">
      <div className="gantt__legend">
        <span className="gantt-legend-item">
          <i className="gantt-swatch gantt-swatch--fixture" /> Fixture Design
        </span>
        <span className="gantt-legend-item">
          <i className="gantt-swatch gantt-swatch--ncp" /> NCP
        </span>
        <span className="gantt-legend-item">
          <i className="gantt-swatch gantt-swatch--machining" /> Machining
        </span>
        <span className="gantt-legend-item">
          <i className="gantt-swatch gantt-swatch--planned" /> Planned
        </span>
        <span className="gantt-legend-item">
          <i className="gantt-swatch gantt-swatch--actual" /> Actual
        </span>
        <span className="gantt-legend-item gantt-legend-item--delayed">
          <i className="gantt-swatch gantt-swatch--delayed" /> Delayed
        </span>
      </div>

      <div className="gantt__scroll">
        <div className="gantt__inner" style={{ minWidth: 220 + timelineWidth }}>
          <div className="gantt__header">
            <div className="gantt__label-col gantt__label-col--head">Project / Part</div>
            <div className="gantt__timeline-head" style={{ width: timelineWidth }}>
              {columns.map((col) => (
                <div
                  key={col.toISOString()}
                  className="gantt__col-head"
                  style={{ width: colWidth }}
                >
                  {formatHeader(col, scale)}
                </div>
              ))}
            </div>
          </div>

          {rows.map((row) => (
            <div
              key={row.item.id}
              className={`gantt__row${row.isDelayed ? ' gantt__row--delayed' : ''}`}
            >
              <div className="gantt__label-col" title={row.label}>
                <span className="gantt__row-title">{row.label}</span>
                {row.isDelayed && (
                  <span className="gantt__delayed-tag">
                    Delayed: {row.delayedProcesses.map((p) => PROCESS_LABELS[p]).join(', ')}
                  </span>
                )}
              </div>
              <div
                className="gantt__timeline"
                style={{ width: timelineWidth, height: rowHeight }}
              >
                <div className="gantt__grid">
                  {columns.map((col) => (
                    <div
                      key={col.toISOString()}
                      className="gantt__grid-cell"
                      style={{ width: colWidth, height: rowHeight }}
                    />
                  ))}
                  {todayOffset !== null && scale === 'days' && (
                    <div
                      className="gantt__today-line"
                      style={{ left: todayOffset * colWidth + colWidth / 2 }}
                    />
                  )}
                </div>
                <div className="gantt__bars">
                  {row.bars.map((bar, idx) => {
                    const pos = barPosition(bar.start, bar.end);
                    const kindClass =
                      bar.kind === 'planned' ? 'gantt-bar--planned' : 'gantt-bar--actual';
                    const delayedClass = bar.processDelayed ? 'gantt-bar--process-delayed' : '';
                    return (
                      <div
                        key={`${bar.stage}-${bar.kind}-${idx}`}
                        className={`gantt-bar ${STAGE_STYLES[bar.stage]} ${kindClass} ${delayedClass}`}
                        style={{
                          left: pos.left,
                          width: pos.width,
                          top: barTop(bar.lane, bar.kind),
                          height: barHeight(bar.kind),
                        }}
                        title={`${PROCESS_LABELS[bar.stage]} (${bar.kind}): ${bar.start.toLocaleDateString()} – ${bar.end.toLocaleDateString()}`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
