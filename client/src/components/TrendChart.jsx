import { formatMoney, shortMonth } from '../utils/format';

// Simple bar chart of the last 6 months, built with plain divs (no chart library).
export default function TrendChart({ trend, currentMonth }) {
  if (!trend) return null;
  const max = Math.max(...trend.map((t) => t.total), 1);

  return (
    <section className="card">
      <h2>Last 6 months</h2>
      <div className="trend">
        {trend.map((t) => (
          <div key={t.month} className="trend-col" title={`${t.month}: ${formatMoney(t.total)}`}>
            <div className="trend-bar-wrap">
              <div
                className={`trend-bar ${t.month === currentMonth ? 'trend-bar-current' : ''}`}
                style={{ height: `${(t.total / max) * 100}%` }}
              />
            </div>
            <span className="small muted">{shortMonth(t.month)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
