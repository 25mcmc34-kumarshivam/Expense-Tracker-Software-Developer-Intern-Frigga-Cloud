import { useState } from 'react';
import { formatMoney } from '../utils/format';

function BudgetCard({ budget, onSave }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  const startEdit = () => {
    setValue(budget ? String(budget.limit) : '');
    setError('');
    setEditing(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    const limit = Number(value);
    if (!value || !Number.isFinite(limit) || limit < 1) {
      setError('Enter an amount of at least 1');
      return;
    }
    if (await onSave(limit)) setEditing(false);
  };

  if (editing) {
    return (
      <form className="card stat" onSubmit={submit}>
        <span className="stat-label">Monthly budget</span>
        <input
          type="number"
          min="1"
          step="0.01"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Budget amount"
        />
        {error && <span className="field-error">{error}</span>}
        <div className="row">
          <button type="submit" className="btn btn-primary btn-sm">Save</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Cancel</button>
          {budget && (
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              onClick={async () => (await onSave(null)) && setEditing(false)}
            >
              Remove
            </button>
          )}
        </div>
      </form>
    );
  }

  if (!budget) {
    return (
      <div className="card stat">
        <span className="stat-label">Monthly budget</span>
        <span className="muted">No budget set</span>
        <button type="button" className="btn btn-link" onClick={startEdit}>+ Set budget</button>
      </div>
    );
  }

  const over = budget.remaining < 0;
  const level = budget.percentUsed >= 100 ? 'danger' : budget.percentUsed >= 80 ? 'warn' : 'ok';
  return (
    <div className="card stat">
      <span className="stat-label">
        Budget {formatMoney(budget.limit)}{' '}
        <button type="button" className="btn btn-link btn-sm" onClick={startEdit}>Edit</button>
      </span>
      <span className={`stat-value ${over ? 'text-danger' : ''}`}>
        {over ? `${formatMoney(-budget.remaining)} over` : `${formatMoney(budget.remaining)} left`}
      </span>
      <div className="progress" role="progressbar" aria-valuenow={budget.percentUsed} aria-valuemin={0} aria-valuemax={100}>
        <div className={`progress-bar ${level}`} style={{ width: `${Math.min(budget.percentUsed, 100)}%` }} />
      </div>
      <span className="muted small">{budget.percentUsed}% used</span>
    </div>
  );
}

export default function SummaryCards({ summary, loading, onBudgetSave }) {
  if (!summary) {
    return <div className="stats">{loading ? <div className="card muted">Loading summary…</div> : null}</div>;
  }
  const top = summary.byCategory[0];
  return (
    <div className="stats">
      <div className="card stat">
        <span className="stat-label">Total spent</span>
        <span className="stat-value">{formatMoney(summary.total)}</span>
        <span className="muted small">{summary.count} expense{summary.count === 1 ? '' : 's'}</span>
      </div>
      <div className="card stat">
        <span className="stat-label">Top category</span>
        <span className="stat-value">{top ? top.category : '—'}</span>
        <span className="muted small">{top ? `${formatMoney(top.total)} · ${top.percent}%` : 'No spending yet'}</span>
      </div>
      <BudgetCard key={summary.month} budget={summary.budget} onSave={onBudgetSave} />
    </div>
  );
}
