import { cloneElement, useEffect, useId, useRef, useState } from 'react';
import { CATEGORIES } from '../constants';
import { todayLocal } from '../utils/format';

const EMPTY = { title: '', amount: '', category: 'Food', date: todayLocal(), note: '' };

function toFormValues(expense) {
  if (!expense) return { ...EMPTY, date: todayLocal() };
  return {
    title: expense.title,
    amount: String(expense.amount),
    category: expense.category,
    date: expense.date.slice(0, 10),
    note: expense.note || '',
  };
}

// Client-side checks mirror the server rules so users get instant feedback.
// The server still validates everything — this is only for convenience.
function validate(values) {
  const errors = {};
  const amount = Number(values.amount);
  if (!values.title.trim()) errors.title = 'Title is required';
  else if (values.title.trim().length > 100) errors.title = 'Max 100 characters';
  if (values.amount === '' || !Number.isFinite(amount)) errors.amount = 'Enter an amount';
  else if (amount <= 0) errors.amount = 'Amount must be greater than 0';
  if (!values.date) errors.date = 'Pick a date';
  else if (values.date > todayLocal()) errors.date = 'Date cannot be in the future';
  if (values.note.length > 500) errors.note = 'Max 500 characters';
  return errors;
}

export default function ExpenseForm({ initial, onSave, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(initial));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isEdit = Boolean(initial);
  const formRef = useRef(null);

  // When editing starts, bring the form into view (it can be far up on small screens).
  useEffect(() => {
    if (isEdit) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [isEdit]);

  const update = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await onSave({ ...values, amount: Number(values.amount), title: values.title.trim() });
      if (!isEdit) setValues((v) => ({ ...EMPTY, category: v.category, date: v.date }));
    } catch (err) {
      // Show field errors returned by the API next to the matching inputs.
      setErrors(err.details || {});
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const idPrefix = useId();

  // Renders a label, the input and its error message. The error sits outside the
  // <label> (so it is not read as part of the field's name) and is linked to the
  // input with aria-describedby. cloneElement adds the id/aria props to every
  // input here, so no field can forget them.
  const field = (name, label, input) => {
    const inputId = `${idPrefix}-${name}`;
    const errorId = `${inputId}-error`;
    const error = errors[name];
    return (
      <div className="field">
        <label htmlFor={inputId}>{label}</label>
        {cloneElement(input, {
          id: inputId,
          'aria-invalid': Boolean(error),
          'aria-describedby': error ? errorId : undefined,
        })}
        {error && <span id={errorId} className="field-error">{error}</span>}
      </div>
    );
  };

  return (
    <form ref={formRef} className={`card form ${isEdit ? 'form-editing' : ''}`} onSubmit={handleSubmit} noValidate>
      <h2>{isEdit ? 'Edit expense' : 'Add expense'}</h2>
      {formError && <div className="alert alert-error" role="alert">{formError}</div>}

      {field('title', 'Title', (
        <input value={values.title} onChange={update('title')} placeholder="e.g. Groceries" maxLength={100} />
      ))}

      <div className="row">
        {field('amount', 'Amount (₹)', (
          <input type="number" min="0.01" step="0.01" value={values.amount} onChange={update('amount')} placeholder="0.00" />
        ))}
        {field('date', 'Date', (
          <input type="date" value={values.date} max={todayLocal()} onChange={update('date')} />
        ))}
      </div>

      {field('category', 'Category', (
        <select value={values.category} onChange={update('category')}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      ))}

      {field('note', 'Note (optional)', (
        <textarea rows={2} value={values.note} onChange={update('note')} maxLength={500} placeholder="Any details" />
      ))}

      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add expense'}
        </button>
        {isEdit && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
