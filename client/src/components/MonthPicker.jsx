import { currentMonthLocal, formatMonth, shiftMonth } from '../utils/format';

export default function MonthPicker({ month, onChange }) {
  const isCurrent = month === currentMonthLocal();
  return (
    <div className="month-picker">
      <button type="button" className="btn btn-ghost" onClick={() => onChange(shiftMonth(month, -1))} aria-label="Previous month">
        ‹
      </button>
      <span className="month-label">{formatMonth(month)}</span>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => onChange(shiftMonth(month, 1))}
        disabled={isCurrent}
        aria-label="Next month"
      >
        ›
      </button>
      {!isCurrent && (
        <button type="button" className="btn btn-link" onClick={() => onChange(currentMonthLocal())}>
          Today
        </button>
      )}
    </div>
  );
}
