import { useEffect, useState } from 'react';
import { CATEGORIES, SORT_OPTIONS } from '../constants';

export default function Filters({ filters, onChange }) {
  const [search, setSearch] = useState(filters.search);

  // Debounce: only send the search to the API 300ms after the user stops typing.
  useEffect(() => {
    if (search === filters.search) return undefined;
    const timer = setTimeout(() => onChange({ ...filters, search }), 300);
    return () => clearTimeout(timer);
  }, [search, filters, onChange]);

  const hasFilters = filters.category || filters.search || filters.sort !== 'date_desc';

  return (
    <div className="filters">
      <input
        type="search"
        placeholder="Search by title…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Search expenses"
      />
      <select
        value={filters.category}
        onChange={(e) => onChange({ ...filters, category: e.target.value })}
        aria-label="Filter by category"
      >
        <option value="">All categories</option>
        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <select value={filters.sort} onChange={(e) => onChange({ ...filters, sort: e.target.value })} aria-label="Sort">
        {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {hasFilters && (
        <button
          type="button"
          className="btn btn-link"
          onClick={() => {
            setSearch('');
            onChange({ category: '', search: '', sort: 'date_desc' });
          }}
        >
          Clear
        </button>
      )}
    </div>
  );
}
