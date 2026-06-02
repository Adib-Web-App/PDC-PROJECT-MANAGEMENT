interface DateValidationDialogProps {
  onKeep: () => void;
  onChangeDate: () => void;
}

export function DateValidationDialog({
  onKeep,
  onChangeDate,
}: DateValidationDialogProps) {
  return (
    <div className="date-validation-backdrop" role="presentation">
      <div
        className="date-validation-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="date-validation-title"
        aria-describedby="date-validation-desc"
      >
        <h4 id="date-validation-title">Non-working day</h4>
        <p id="date-validation-desc">
          The selected date falls on a weekend or public holiday. Do you want to keep
          this date?
        </p>
        <div className="date-validation-dialog__actions">
          <button type="button" className="btn btn--primary" onClick={onKeep}>
            Keep Date
          </button>
          <button type="button" className="btn btn--ghost" onClick={onChangeDate}>
            Change Date
          </button>
        </div>
      </div>
    </div>
  );
}
