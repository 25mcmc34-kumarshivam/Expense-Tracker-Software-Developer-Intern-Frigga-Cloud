const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { CATEGORIES, MONTH_REGEX, MAX_AMOUNT, SORT_KEYS, MAX_PAGE } = require('../config/constants');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// "2026-12-21" -> Date at UTC midnight, or null if it is not a real calendar date.
function parseDateOnly(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

// Accepts only a real number or a numeric string ("12.5"). Anything else
// (booleans, arrays, objects, "") returns NaN, so Number(true) === 1 or
// Number([5]) === 5 can never sneak through as a valid amount.
function toNumber(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
}

// Validates and normalises the body for creating/updating an expense.
// On success, req.body is replaced with only the allowed, cleaned fields.
function validateExpenseBody(req, res, next) {
  const { title, amount, category, date, note } = req.body || {};
  const errors = {};

  if (typeof title !== 'string' || title.trim() === '') {
    errors.title = 'Title is required';
  } else if (title.trim().length > 100) {
    errors.title = 'Title must be at most 100 characters';
  }

  const numericAmount = toNumber(amount);
  if (!Number.isFinite(numericAmount)) {
    errors.amount = 'Amount must be a number';
  } else if (numericAmount <= 0) {
    errors.amount = 'Amount must be greater than 0';
  } else if (numericAmount > MAX_AMOUNT) {
    errors.amount = 'Amount is too large';
  }

  if (!CATEGORIES.includes(category)) {
    errors.category = `Category must be one of: ${CATEGORIES.join(', ')}`;
  }

  const parsedDate = parseDateOnly(date);
  if (!parsedDate) {
    errors.date = 'Date must be a valid date in YYYY-MM-DD format';
  } else if (parsedDate > new Date()) {
    errors.date = 'Date cannot be in the future';
  }

  if (note !== undefined && note !== null && typeof note !== 'string') {
    errors.note = 'Note must be text';
  } else if (typeof note === 'string' && note.trim().length > 500) {
    errors.note = 'Note must be at most 500 characters';
  }

  if (Object.keys(errors).length > 0) {
    return next(ApiError.badRequest('Validation failed', errors));
  }

  req.body = {
    title: title.trim(),
    // Store money rounded to 2 decimal places.
    amount: Math.round(numericAmount * 100) / 100,
    category,
    date: parsedDate,
    note: typeof note === 'string' ? note.trim() : '',
  };
  next();
}

function validateObjectId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(ApiError.badRequest('Invalid expense id'));
  }
  next();
}

// Validates the query string of list/summary routes:
// ?month=YYYY-MM, ?category=, ?search=, ?sort=, ?page=, ?limit=
function validateListQuery(req, res, next) {
  const errors = {};

  // A repeated key (?search=a&search=b) arrives as an array. Every parameter
  // must be a single string, otherwise later code like search.trim() would crash.
  for (const [key, value] of Object.entries(req.query)) {
    if (typeof value !== 'string') errors[key] = `${key} must be a single value`;
  }
  if (Object.keys(errors).length > 0) {
    return next(ApiError.badRequest('Invalid query parameters', errors));
  }

  const { month, category, search, sort, page, limit } = req.query;
  const isIntInRange = (value, min, max) => {
    const n = Number(value);
    return Number.isInteger(n) && n >= min && n <= max;
  };

  if (month !== undefined && !MONTH_REGEX.test(month)) {
    errors.month = 'Month must be in YYYY-MM format';
  }
  if (category !== undefined && category !== '' && !CATEGORIES.includes(category)) {
    errors.category = 'Invalid category';
  }
  if (search !== undefined && search.length > 100) {
    errors.search = 'Search must be at most 100 characters';
  }
  if (sort !== undefined && sort !== '' && !SORT_KEYS.includes(sort)) {
    errors.sort = `Sort must be one of: ${SORT_KEYS.join(', ')}`;
  }
  if (page !== undefined && !isIntInRange(page, 1, MAX_PAGE)) {
    errors.page = `Page must be an integer between 1 and ${MAX_PAGE}`;
  }
  if (limit !== undefined && !isIntInRange(limit, 1, 100)) {
    errors.limit = 'Limit must be an integer between 1 and 100';
  }

  if (Object.keys(errors).length > 0) {
    return next(ApiError.badRequest('Invalid query parameters', errors));
  }
  next();
}

// Used on every /api/budgets/:month route so a bad month is always a 400.
function validateMonthParam(req, res, next) {
  if (!MONTH_REGEX.test(req.params.month)) {
    return next(ApiError.badRequest('Validation failed', { month: 'Month must be in YYYY-MM format' }));
  }
  next();
}

function validateBudgetBody(req, res, next) {
  const limit = toNumber(req.body?.limit);
  if (!Number.isFinite(limit) || limit < 1) {
    return next(ApiError.badRequest('Validation failed', { limit: 'Budget must be a number of at least 1' }));
  }
  // Without this cap, a huge value like 1e307 overflows to Infinity when rounded below.
  if (limit > MAX_AMOUNT) {
    return next(ApiError.badRequest('Validation failed', { limit: 'Budget is too large' }));
  }
  req.body = { limit: Math.round(limit * 100) / 100 };
  next();
}

module.exports = {
  validateExpenseBody,
  validateObjectId,
  validateListQuery,
  validateBudgetBody,
  validateMonthParam,
  parseDateOnly,
};
