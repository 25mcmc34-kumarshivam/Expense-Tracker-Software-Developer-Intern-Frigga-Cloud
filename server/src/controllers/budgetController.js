const Budget = require('../models/Budget');
const ApiError = require('../utils/ApiError');
const { MONTH_REGEX } = require('../config/constants');

// GET /api/budgets/:month
async function getBudget(req, res) {
  if (!MONTH_REGEX.test(req.params.month)) {
    throw ApiError.badRequest('Month must be in YYYY-MM format');
  }
  const budget = await Budget.findOne({ month: req.params.month }).lean();
  res.json({ data: budget }); // null when no budget is set
}

// PUT /api/budgets/:month  — creates or updates the month's budget (upsert).
async function setBudget(req, res) {
  const budget = await Budget.findOneAndUpdate(
    { month: req.params.month },
    { limit: req.body.limit },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ data: budget });
}

// DELETE /api/budgets/:month
async function deleteBudget(req, res) {
  const result = await Budget.findOneAndDelete({ month: req.params.month });
  if (!result) throw ApiError.notFound('No budget set for this month');
  res.status(204).end();
}

module.exports = { getBudget, setBudget, deleteBudget };
