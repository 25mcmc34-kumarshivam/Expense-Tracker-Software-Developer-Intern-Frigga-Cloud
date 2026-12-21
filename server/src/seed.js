// Sample data for demos. `npm run seed` loads it into the database in MONGO_URI
// (replacing existing expenses/budgets). `npm run dev:memory` loads it automatically.
const Expense = require('./models/Expense');
const Budget = require('./models/Budget');
const { previousMonths } = require('./utils/dates');

const TEMPLATES = [
  ['Groceries', 'Food', 1850],
  ['Metro card recharge', 'Transport', 500],
  ['Electricity bill', 'Bills', 1400],
  ['Mobile recharge', 'Bills', 299],
  ['Lunch with friends', 'Food', 640],
  ['Movie tickets', 'Entertainment', 450],
  ['Pharmacy', 'Health', 320],
  ['Udemy course', 'Education', 499],
  ['T-shirt', 'Shopping', 799],
  ['Cab to airport', 'Transport', 720],
  ['Coffee', 'Food', 180],
  ['Internet bill', 'Bills', 699],
];

function buildSampleExpenses(today = new Date()) {
  const thisMonth = today.toISOString().slice(0, 7);
  const months = previousMonths(thisMonth, 6);
  const expenses = [];

  months.forEach((month, mIndex) => {
    const [y, m] = month.split('-').map(Number);
    const isCurrent = month === thisMonth;
    const lastDay = isCurrent ? today.getUTCDate() : new Date(Date.UTC(y, m, 0)).getUTCDate();
    // Fewer entries in older months so the trend chart shows variation.
    const count = isCurrent ? TEMPLATES.length : 5 + mIndex;

    for (let i = 0; i < count; i += 1) {
      const [title, category, base] = TEMPLATES[i % TEMPLATES.length];
      const day = 1 + ((i * 3 + mIndex) % lastDay);
      expenses.push({
        title,
        category,
        amount: Math.round(base * (0.8 + ((i + mIndex) % 5) * 0.1)),
        date: new Date(Date.UTC(y, m - 1, day)),
      });
    }
  });

  return { expenses, budget: { month: thisMonth, limit: 9000 } };
}

async function seedDatabase() {
  const { expenses, budget } = buildSampleExpenses();
  await Expense.deleteMany({});
  await Budget.deleteMany({});
  await Expense.insertMany(expenses);
  await Budget.create(budget);
  return expenses.length;
}

module.exports = { seedDatabase, buildSampleExpenses };

// Run directly: `node src/seed.js`
if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });
  const { connectDB, disconnectDB } = require('./config/db');
  connectDB(process.env.MONGO_URI)
    .then(seedDatabase)
    .then((n) => console.log(`Seeded ${n} expenses and 1 budget`))
    .catch((err) => {
      console.error('Seeding failed:', err.message);
      process.exitCode = 1;
    })
    .finally(disconnectDB);
}
