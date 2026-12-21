// Fixed list of expense categories shared by validation, the model and the API.
const CATEGORIES = [
  'Food',
  'Transport',
  'Shopping',
  'Bills',
  'Health',
  'Entertainment',
  'Education',
  'Other',
];

// Month keys look like "2026-12".
const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

// Upper limit for any money value (expense amount or budget), to keep numbers sane.
const MAX_AMOUNT = 10000000;

// Allowed ?sort= values for GET /api/expenses.
const SORT_KEYS = ['date_desc', 'date_asc', 'amount_desc', 'amount_asc'];

// Highest ?page= allowed. Stops requests like page=1e20 that force huge database skips.
const MAX_PAGE = 1000;

module.exports = { CATEGORIES, MONTH_REGEX, MAX_AMOUNT, SORT_KEYS, MAX_PAGE };
