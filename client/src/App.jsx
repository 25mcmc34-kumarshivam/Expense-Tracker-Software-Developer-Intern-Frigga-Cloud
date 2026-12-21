import { useCallback, useState } from 'react';
import { api } from './api/client';
import { useApi } from './hooks/useApi';
import { PAGE_SIZE } from './constants';
import { currentMonthLocal } from './utils/format';
import MonthPicker from './components/MonthPicker';
import SummaryCards from './components/SummaryCards';
import CategoryBreakdown from './components/CategoryBreakdown';
import TrendChart from './components/TrendChart';
import ExpenseForm from './components/ExpenseForm';
import Filters from './components/Filters';
import ExpenseList from './components/ExpenseList';
import Toast from './components/Toast';

const DEFAULT_FILTERS = { category: '', search: '', sort: 'date_desc' };

export default function App() {
  const [month, setMonth] = useState(currentMonthLocal());
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // expense being edited, or null
  const [refreshKey, setRefreshKey] = useState(0); // bump to re-fetch after changes
  const [toast, setToast] = useState(null);

  const summary = useApi((signal) => api.getSummary(month, signal), [month, refreshKey]);
  const expenses = useApi(
    (signal) => api.listExpenses({ month, ...filters, page, limit: PAGE_SIZE }, signal),
    [month, filters, page, refreshKey]
  );

  const summaryData = summary.data?.data;

  const notify = (message, type = 'success') => setToast({ message, type, id: Date.now() });
  const refresh = () => setRefreshKey((k) => k + 1);

  const changeMonth = (m) => {
    setMonth(m);
    setPage(1);
    setEditing(null);
  };

  // useCallback keeps these functions stable between renders, so child effects
  // (search debounce, toast timer) are not restarted on every App render.
  const changeFilters = useCallback((next) => {
    setFilters(next);
    setPage(1);
  }, []);
  const closeToast = useCallback(() => setToast(null), []);

  const handleSave = async (data) => {
    if (editing) {
      await api.updateExpense(editing._id, data);
      notify('Expense updated');
      setEditing(null);
    } else {
      await api.createExpense(data);
      notify('Expense added');
    }
    // Jump to the month of the saved expense so the user sees it in the list.
    const savedMonth = data.date.slice(0, 7);
    if (savedMonth !== month) changeMonth(savedMonth);
    refresh();
  };

  const handleDelete = async (expense) => {
    if (!window.confirm(`Delete "${expense.title}"?`)) return;
    try {
      await api.deleteExpense(expense._id);
      if (editing?._id === expense._id) setEditing(null);
      // If this was the last item on the page, go back one page.
      if (expenses.data?.data.length === 1 && page > 1) setPage(page - 1);
      notify('Expense deleted');
      refresh();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleBudgetSave = async (limit) => {
    try {
      if (limit === null) await api.deleteBudget(month);
      else await api.setBudget(month, limit);
      notify(limit === null ? 'Budget removed' : 'Budget saved');
      refresh();
      return true;
    } catch (err) {
      notify(err.message, 'error');
      return false;
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>Expense Tracker</h1>
          <p className="subtitle">Track spending, stay within budget.</p>
        </div>
        <MonthPicker month={month} onChange={changeMonth} />
      </header>

      {summary.error && <div className="alert alert-error">{summary.error}</div>}

      <SummaryCards summary={summaryData} loading={summary.loading} onBudgetSave={handleBudgetSave} />

      <div className="grid">
        <aside className="column">
          <ExpenseForm
            key={editing?._id || 'new'}
            initial={editing}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
          />
          <CategoryBreakdown items={summaryData?.byCategory} />
          <TrendChart trend={summaryData?.trend} currentMonth={month} />
        </aside>

        <main className="column">
          <section className="card">
            <h2>Expenses</h2>
            <Filters filters={filters} onChange={changeFilters} />
            <ExpenseList
              result={expenses.data}
              loading={expenses.loading}
              error={expenses.error}
              editingId={editing?._id}
              onEdit={setEditing}
              onDelete={handleDelete}
              onPageChange={setPage}
            />
          </section>
        </main>
      </div>

      {toast && <Toast key={toast.id} {...toast} onClose={closeToast} />}
    </div>
  );
}
