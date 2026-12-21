const Expense = require('../models/Expense');
const Budget = require('../models/Budget');
const ApiError = require('../utils/ApiError');
const { currentMonth, monthRange, previousMonths } = require('../utils/dates');

const SORT_OPTIONS = {
  date_desc: { date: -1, createdAt: -1 },
  date_asc: { date: 1, createdAt: 1 },
  amount_desc: { amount: -1, date: -1 },
  amount_asc: { amount: 1, date: -1 },
};

const TREND_MONTHS = 6;

// Escape user input before putting it in a RegExp, so "(" or "." are matched literally.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Builds the MongoDB filter from ?month, ?category and ?search.
function buildFilter({ month, category, search }) {
  const filter = {};
  if (month) {
    const { start, end } = monthRange(month);
    filter.date = { $gte: start, $lt: end };
  }
  if (category) filter.category = category;
  if (search && search.trim()) {
    filter.title = { $regex: escapeRegex(search.trim().slice(0, 100)), $options: 'i' };
  }
  return filter;
}

// GET /api/expenses
async function listExpenses(req, res) {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const sort = SORT_OPTIONS[req.query.sort] || SORT_OPTIONS.date_desc;
  const filter = buildFilter(req.query);

  const [items, total] = await Promise.all([
    Expense.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Expense.countDocuments(filter),
  ]);

  res.json({
    data: items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

// GET /api/expenses/:id
async function getExpense(req, res) {
  const expense = await Expense.findById(req.params.id).lean();
  if (!expense) throw ApiError.notFound('Expense not found');
  res.json({ data: expense });
}

// POST /api/expenses
async function createExpense(req, res) {
  const expense = await Expense.create(req.body);
  res.status(201).json({ data: expense });
}

// PUT /api/expenses/:id
async function updateExpense(req, res) {
  const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!expense) throw ApiError.notFound('Expense not found');
  res.json({ data: expense });
}

// DELETE /api/expenses/:id
async function deleteExpense(req, res) {
  const expense = await Expense.findByIdAndDelete(req.params.id);
  if (!expense) throw ApiError.notFound('Expense not found');
  res.status(204).end();
}

// GET /api/expenses/summary?month=YYYY-MM
// Totals for the month, a per-category breakdown, budget status and a 6-month trend.
async function getSummary(req, res) {
  const month = req.query.month || currentMonth();
  const { start, end } = monthRange(month);
  const trendMonths = previousMonths(month, TREND_MONTHS);
  const trendStart = monthRange(trendMonths[0]).start;

  const [byCategory, trendRaw, budget] = await Promise.all([
    Expense.aggregate([
      { $match: { date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    Expense.aggregate([
      { $match: { date: { $gte: trendStart, $lt: end } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
          total: { $sum: '$amount' },
        },
      },
    ]),
    Budget.findOne({ month }).lean(),
  ]);

  const round = (n) => Math.round(n * 100) / 100;
  const total = round(byCategory.reduce((sum, c) => sum + c.total, 0));
  const count = byCategory.reduce((sum, c) => sum + c.count, 0);

  // Fill months with no spending with 0 so the chart always has 6 bars.
  const trendMap = new Map(trendRaw.map((t) => [t._id, t.total]));
  const trend = trendMonths.map((m) => ({ month: m, total: round(trendMap.get(m) || 0) }));

  res.json({
    data: {
      month,
      total,
      count,
      byCategory: byCategory.map((c) => ({
        category: c._id,
        total: round(c.total),
        count: c.count,
        percent: total > 0 ? round((c.total / total) * 100) : 0,
      })),
      budget: budget
        ? {
            limit: budget.limit,
            remaining: round(budget.limit - total),
            percentUsed: round((total / budget.limit) * 100),
          }
        : null,
      trend,
    },
  });
}

module.exports = {
  listExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  getSummary,
};
