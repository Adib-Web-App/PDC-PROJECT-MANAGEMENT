import { OVERALL_STATUSES, type ScheduleFilters } from '../types/schedule';

interface ScheduleFiltersProps {
  filters: ScheduleFilters;
  onChange: (filters: ScheduleFilters) => void;
  onClear: () => void;
}

export function ScheduleFiltersBar({
  filters,
  onChange,
  onClear,
}: ScheduleFiltersProps) {
  const hasActive = Object.values(filters).some(Boolean);

  return (
    <div className="filters">
      <div className="filters__grid">
        <label className="field">
          <span>Project Code</span>
          <input
            type="search"
            placeholder="Filter by project…"
            value={filters.projectCode}
            onChange={(e) => onChange({ ...filters, projectCode: e.target.value })}
          />
        </label>
        <label className="field">
          <span>Fixture Designer</span>
          <input
            type="search"
            placeholder="Filter by designer…"
            value={filters.fixtureDesigner}
            onChange={(e) =>
              onChange({ ...filters, fixtureDesigner: e.target.value })
            }
          />
        </label>
        <label className="field">
          <span>CAM Programmer</span>
          <input
            type="search"
            placeholder="Filter by programmer…"
            value={filters.camProgrammer}
            onChange={(e) => onChange({ ...filters, camProgrammer: e.target.value })}
          />
        </label>
        <label className="field">
          <span>Overall Status</span>
          <select
            value={filters.overallStatus}
            onChange={(e) => onChange({ ...filters, overallStatus: e.target.value })}
          >
            <option value="">All statuses</option>
            {OVERALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>
      {hasActive && (
        <button type="button" className="btn btn--ghost btn--sm" onClick={onClear}>
          Clear filters
        </button>
      )}
    </div>
  );
}
