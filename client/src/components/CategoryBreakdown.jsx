import { CATEGORY_COLORS } from '../constants';
import { formatMoney } from '../utils/format';

export default function CategoryBreakdown({ items }) {
  return (
    <section className="card">
      <h2>By category</h2>
      {!items || items.length === 0 ? (
        <p className="muted small">No spending this month.</p>
      ) : (
        <ul className="breakdown">
          {items.map((c) => (
            <li key={c.category}>
              <div className="breakdown-head">
                <span>{c.category}</span>
                <span className="muted small">{formatMoney(c.total)} · {c.percent}%</span>
              </div>
              <div className="progress">
                <div className="progress-bar" style={{ width: `${c.percent}%`, background: CATEGORY_COLORS[c.category] }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
