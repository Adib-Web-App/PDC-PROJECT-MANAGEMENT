import { useState } from 'react';
import { ValidatedDateInput } from '../components/ValidatedDateInput';
import { useHolidays } from '../context/HolidaysContext';
import type { PublicHoliday, PublicHolidayFormData } from '../types/holiday';

const EMPTY_FORM: PublicHolidayFormData = { date: '', name: '' };

function formatHolidayDate(value: string): string {
  if (!value) return '—';
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function PublicHolidaysPage() {
  const { holidays, ready, addHoliday, updateHoliday, deleteHoliday } = useHolidays();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PublicHoliday | null>(null);
  const [form, setForm] = useState<PublicHolidayFormData>(EMPTY_FORM);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (holiday: PublicHoliday) => {
    setEditing(holiday);
    setForm({ date: holiday.date, name: holiday.name });
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateHoliday(editing.id, form);
    } else {
      addHoliday(form);
    }
    closeForm();
  };

  const sorted = [...holidays].sort((a, b) => a.date.localeCompare(b.date));

  if (!ready) {
    return <p className="loading">Loading public holidays…</p>;
  }

  return (
    <div className="holidays-page">
      <header className="page-header">
        <div>
          <h2>Public Holidays</h2>
          <p className="page-header__desc">
            Holidays are excluded from plan finish calculations along with weekends
            (Saturday and Sunday). Changes update all schedule plan finish dates
            automatically.
          </p>
        </div>
        <button type="button" className="btn btn--primary" onClick={openCreate}>
          + Add holiday
        </button>
      </header>

      {sorted.length === 0 ? (
        <div className="empty-state">
          <p>No public holidays configured.</p>
          <p className="empty-state__hint">
            Add holidays to exclude them from working-day plan finish calculations.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Holiday Date</th>
                <th>Name / Description</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {sorted.map((holiday) => (
                <tr key={holiday.id}>
                  <td data-label="Holiday Date">{formatHolidayDate(holiday.date)}</td>
                  <td data-label="Name">{holiday.name || '—'}</td>
                  <td className="actions-cell" data-label="Actions">
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => openEdit(holiday)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger btn--sm"
                      onClick={() => {
                        if (window.confirm(`Delete holiday "${holiday.name}"?`)) {
                          deleteHoliday(holiday.id);
                        }
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="modal-backdrop" role="presentation" onClick={closeForm}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="holiday-form-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="holiday-form-title">
              {editing ? 'Edit public holiday' : 'New public holiday'}
            </h3>
            <form className="holiday-form" onSubmit={handleSubmit}>
              <label className="field">
                <span>Holiday Date *</span>
                <ValidatedDateInput
                  required
                  value={form.date}
                  excludeHolidayDate={editing?.date}
                  onChange={(date) => setForm((f) => ({ ...f, date }))}
                />
              </label>
              <label className="field">
                <span>Name / Description *</span>
                <input
                  required
                  value={form.name}
                  placeholder="e.g. National Day"
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </label>
              <div className="schedule-form__actions">
                <button type="button" className="btn btn--ghost" onClick={closeForm}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary">
                  {editing ? 'Save changes' : 'Add holiday'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
