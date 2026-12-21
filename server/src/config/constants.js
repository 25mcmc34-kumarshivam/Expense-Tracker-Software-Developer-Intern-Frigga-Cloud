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

module.exports = { CATEGORIES, MONTH_REGEX };
