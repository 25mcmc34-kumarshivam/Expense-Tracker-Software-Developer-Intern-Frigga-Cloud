import { CATEGORY_COLORS } from '../constants';
import { formatDate, formatMoney } from '../utils/format';

export default function ExpenseList({ result, loading, error, editingId, onEdit, onDelete, onPageChange }) {
  if (error) return <div className="alert alert-error" role="alert">{error}</div>;
  if (!result) return <p className="muted">Loading expenses…</p>;

  const { data: items, pagination } = result;
  if (items.length === 0) {
    return <p className="empty">{loading ? 'Loading…' : 'No expenses found for this month and filters.'}</p>;
  }

  return (
    <div className={loading ? 'is-loading' : ''}>
      <ul className="expense-list">
        {items.map((e) => (
          <li key={e._id} className={`expense ${editingId === e._id ? 'expense-active' : ''}`}>
            <span className="dot" style={{ background: CATEGORY_COLORS[e.category] }} aria-hidden />
            <div className="expense-main">
              <span className="expense-title">{e.title}</span>
              <span className="muted small">
                {e.category} · {formatDate(e.date)}
                {e.note && ` · ${e.note}`}
              </span>
            </div>
            <span className="expense-amount">{formatMoney(e.amount)}</span>
            <div className="expense-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(e)} aria-label={`Edit ${e.title}`}>Edit</button>
              <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => onDelete(e)} aria-label={`Delete ${e.title}`}>Delete</button>
            </div>
          </li>
        ))}
      </ul>

      {pagination.totalPages > 1 && (
        <div className="pagination">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={pagination.page <= 1}
            onClick={() => onPageChange(pagination.page - 1)}
          >
            ‹ Prev
          </button>
          <span className="muted small">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} items
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onPageChange(pagination.page + 1)}
          >
            Next ›
          </button>
        </div>
      )}
    </div>
  );
}
