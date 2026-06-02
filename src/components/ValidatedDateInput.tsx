import { useRef, useState, type InputHTMLAttributes } from 'react';
import { useHolidays } from '../context/HolidaysContext';
import { isWeekendOrPublicHoliday } from '../utils/workingDays';
import { DateValidationDialog } from './DateValidationDialog';

interface ValidatedDateInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  /** When editing a holiday, skip flagging its own date as duplicate public holiday. */
  excludeHolidayDate?: string;
}

export function ValidatedDateInput({
  value,
  onChange,
  excludeHolidayDate,
  className,
  ...rest
}: ValidatedDateInputProps) {
  const { holidayDates } = useHolidays();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<string | null>(null);

  const applyDate = (next: string) => {
    if (
      next &&
      isWeekendOrPublicHoliday(next, holidayDates, { excludeHolidayDate })
    ) {
      setPending(next);
      return;
    }
    onChange(next);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    applyDate(e.target.value);
  };

  const handleKeep = () => {
    if (pending !== null) {
      onChange(pending);
      setPending(null);
    }
  };

  const handleChangeDate = () => {
    onChange('');
    setPending(null);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      try {
        inputRef.current?.showPicker?.();
      } catch {
        /* showPicker not supported */
      }
    });
  };

  return (
    <>
      <input
        {...rest}
        ref={inputRef}
        type="date"
        className={className}
        value={value}
        onChange={handleChange}
      />
      {pending !== null && (
        <DateValidationDialog onKeep={handleKeep} onChangeDate={handleChangeDate} />
      )}
    </>
  );
}
