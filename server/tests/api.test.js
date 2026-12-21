// API tests: run with `npm test`. Uses Node's built-in test runner, supertest for
// HTTP calls and an in-memory MongoDB, so no real database is needed.
const { test, describe, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const createApp = require('../src/app');
const Expense = require('../src/models/Expense');
const Budget = require('../src/models/Budget');

let mongo;
const app = createApp();

const validExpense = {
  title: 'Groceries',
  amount: 450.5,
  category: 'Food',
  date: '2026-12-10',
  note: 'Weekly shopping',
};

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('expense-test'));
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Expense.deleteMany({});
  await Budget.deleteMany({});
});

describe('health & categories', () => {
  test('GET /api/health reports DB status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  test('GET /api/categories returns the category list', async () => {
    const res = await request(app).get('/api/categories');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.includes('Food'));
  });

  test('unknown route returns 404 JSON', async () => {
    const res = await request(app).get('/api/nope');
    assert.equal(res.status, 404);
    assert.match(res.body.error.message, /Route not found/);
  });
});

describe('create expense', () => {
  test('creates an expense and saves it in MongoDB', async () => {
    const res = await request(app).post('/api/expenses').send(validExpense);
    assert.equal(res.status, 201);
    assert.equal(res.body.data.title, 'Groceries');
    assert.equal(res.body.data.amount, 450.5);
    assert.equal(res.body.data.date.slice(0, 10), '2026-12-10');

    const inDb = await Expense.findById(res.body.data._id);
    assert.ok(inDb, 'expense should exist in the database');
    assert.equal(inDb.category, 'Food');
  });

  test('trims text and rounds amount to 2 decimals; ignores unknown fields', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send({ ...validExpense, title: '  Taxi  ', amount: '99.999', hacked: true });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.title, 'Taxi');
    assert.equal(res.body.data.amount, 100);
    assert.equal(res.body.data.hacked, undefined);
  });

  test('rejects missing / invalid fields with 400 and field details', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send({ title: '', amount: -5, category: 'Rockets', date: '2026-02-30' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.message, 'Validation failed');
    assert.deepEqual(Object.keys(res.body.error.details).sort(), ['amount', 'category', 'date', 'title']);
    assert.equal(await Expense.countDocuments(), 0);
  });

  test('rejects future dates', async () => {
    const res = await request(app).post('/api/expenses').send({ ...validExpense, date: '2999-01-01' });
    assert.equal(res.status, 400);
    assert.match(res.body.error.details.date, /future/);
  });

  test('rejects malformed JSON', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Content-Type', 'application/json')
      .send('{"title": ');
    assert.equal(res.status, 400);
    assert.match(res.body.error.message, /not valid JSON/);
  });
});

describe('read, update, delete', () => {
  test('GET /:id returns the expense; unknown id -> 404; bad id -> 400', async () => {
    const created = await Expense.create({ ...validExpense, date: new Date('2026-12-10') });

    const ok = await request(app).get(`/api/expenses/${created._id}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.title, 'Groceries');

    const missing = await request(app).get(`/api/expenses/${new mongoose.Types.ObjectId()}`);
    assert.equal(missing.status, 404);

    const bad = await request(app).get('/api/expenses/not-an-id');
    assert.equal(bad.status, 400);
  });

  test('PUT updates an expense', async () => {
    const created = await Expense.create({ ...validExpense, date: new Date('2026-12-10') });
    const res = await request(app)
      .put(`/api/expenses/${created._id}`)
      .send({ ...validExpense, amount: 500, category: 'Shopping' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.amount, 500);
    assert.equal((await Expense.findById(created._id)).category, 'Shopping');
  });

  test('PUT with invalid data does not change the record', async () => {
    const created = await Expense.create({ ...validExpense, date: new Date('2026-12-10') });
    const res = await request(app).put(`/api/expenses/${created._id}`).send({ ...validExpense, amount: 0 });
    assert.equal(res.status, 400);
    assert.equal((await Expense.findById(created._id)).amount, 450.5);
  });

  test('DELETE removes an expense; deleting again -> 404', async () => {
    const created = await Expense.create({ ...validExpense, date: new Date('2026-12-10') });
    const res = await request(app).delete(`/api/expenses/${created._id}`);
    assert.equal(res.status, 204);
    assert.equal(await Expense.countDocuments(), 0);

    const again = await request(app).delete(`/api/expenses/${created._id}`);
    assert.equal(again.status, 404);
  });
});

describe('list with filters', () => {
  beforeEach(async () => {
    await Expense.insertMany([
      { title: 'Lunch', amount: 200, category: 'Food', date: new Date('2026-12-05') },
      { title: 'Bus pass', amount: 800, category: 'Transport', date: new Date('2026-12-01') },
      { title: 'Dinner (party)', amount: 1200, category: 'Food', date: new Date('2026-12-20') },
      { title: 'Old lunch', amount: 150, category: 'Food', date: new Date('2026-11-28') },
    ]);
  });

  test('filters by month, newest first', async () => {
    const res = await request(app).get('/api/expenses?month=2026-12');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data.map((e) => e.title), ['Dinner (party)', 'Lunch', 'Bus pass']);
    assert.equal(res.body.pagination.total, 3);
  });

  test('filters by category and search (case-insensitive, special chars safe)', async () => {
    const byCategory = await request(app).get('/api/expenses?month=2026-12&category=Food');
    assert.equal(byCategory.body.data.length, 2);

    const search = await request(app).get('/api/expenses?search=LUNCH');
    assert.equal(search.body.data.length, 2);

    const special = await request(app).get(`/api/expenses?search=${encodeURIComponent('(party')}`);
    assert.equal(special.status, 200);
    assert.equal(special.body.data.length, 1);
  });

  test('sorts by amount and paginates', async () => {
    const res = await request(app).get('/api/expenses?sort=amount_desc&limit=2&page=2');
    assert.deepEqual(res.body.data.map((e) => e.amount), [200, 150]);
    assert.deepEqual(res.body.pagination, { page: 2, limit: 2, total: 4, totalPages: 2 });
  });

  test('rejects invalid query parameters', async () => {
    const res = await request(app).get('/api/expenses?month=2026-13&limit=1000');
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.month);
    assert.ok(res.body.error.details.limit);
  });
});

describe('summary & budget', () => {
  test('summary totals by category, budget usage and 6-month trend', async () => {
    await Expense.insertMany([
      { title: 'A', amount: 300, category: 'Food', date: new Date('2026-12-02') },
      { title: 'B', amount: 100, category: 'Food', date: new Date('2026-12-03') },
      { title: 'C', amount: 600, category: 'Bills', date: new Date('2026-12-31') },
      { title: 'D', amount: 50, category: 'Bills', date: new Date('2026-10-15') },
    ]);
    await request(app).put('/api/budgets/2026-12').send({ limit: 800 }).expect(200);

    const res = await request(app).get('/api/expenses/summary?month=2026-12');
    assert.equal(res.status, 200);
    const s = res.body.data;
    assert.equal(s.total, 1000);
    assert.equal(s.count, 3);
    assert.deepEqual(s.byCategory[0], { category: 'Bills', total: 600, count: 1, percent: 60 });
    assert.deepEqual(s.budget, { limit: 800, remaining: -200, percentUsed: 125 });
    assert.equal(s.trend.length, 6);
    assert.deepEqual(s.trend.slice(-3), [
      { month: '2026-10', total: 50 },
      { month: '2026-11', total: 0 },
      { month: '2026-12', total: 1000 },
    ]);
  });

  test('summary for an empty month returns zeros and no budget', async () => {
    const res = await request(app).get('/api/expenses/summary?month=2025-01');
    assert.equal(res.body.data.total, 0);
    assert.equal(res.body.data.budget, null);
    assert.deepEqual(res.body.data.byCategory, []);
  });

  test('budget upsert, validation and delete', async () => {
    await request(app).put('/api/budgets/2026-12').send({ limit: 5000 }).expect(200);
    const updated = await request(app).put('/api/budgets/2026-12').send({ limit: 7000 });
    assert.equal(updated.body.data.limit, 7000);
    assert.equal(await Budget.countDocuments(), 1, 'second PUT should update, not duplicate');

    await request(app).put('/api/budgets/2026-12').send({ limit: 0 }).expect(400);
    await request(app).put('/api/budgets/12-2026').send({ limit: 10 }).expect(400);

    await request(app).delete('/api/budgets/2026-12').expect(204);
    const after = await request(app).get('/api/budgets/2026-12');
    assert.equal(after.body.data, null);
  });
});

// Edge cases reported by the Code0 Bug Hunter review, each checked by hand first.
describe('edge cases from bug-hunt review', () => {
  test('oversized JSON body returns 413, not 500 (reported issue was a false alarm)', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Content-Type', 'application/json')
      .send(`{"x":"${'a'.repeat(10240)}"}`);
    assert.equal(res.status, 413);
  });

  test('budget limit too large (would overflow to Infinity) is rejected', async () => {
    const res = await request(app)
      .put('/api/budgets/2026-01')
      .set('Content-Type', 'application/json')
      .send('{"limit":1e307}');
    assert.equal(res.status, 400);
    assert.match(res.body.error.details.limit, /too large/);
    assert.equal(await Budget.countDocuments(), 0);
  });

  test('budget limit must be a number, not a boolean or array', async () => {
    for (const limit of [true, [5], { n: 5 }, '', null]) {
      const res = await request(app).put('/api/budgets/2026-02').send({ limit });
      assert.equal(res.status, 400, `limit ${JSON.stringify(limit)} should be rejected`);
    }
    assert.equal(await Budget.countDocuments(), 0);

    const ok = await request(app).put('/api/budgets/2026-02').send({ limit: '2500.5' });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.limit, 2500.5);
  });

  test('expense amount must be a number, not a boolean or array', async () => {
    for (const amount of [true, [100]]) {
      const res = await request(app).post('/api/expenses').send({ ...validExpense, amount });
      assert.equal(res.status, 400, `amount ${JSON.stringify(amount)} should be rejected`);
    }
  });

  test('invalid month is a 400 on every budget route, including DELETE', async () => {
    await request(app).get('/api/budgets/2026-13').expect(400);
    await request(app).put('/api/budgets/2026-13').send({ limit: 100 }).expect(400);
    const res = await request(app).delete('/api/budgets/2026-13');
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.month);
  });
});

// Findings from the Code0 Security Reviewer, each reproduced by hand first.
describe('security review fixes', () => {
  test('repeated query keys (arrays) return 400 instead of crashing with 500', async () => {
    const res = await request(app).get('/api/expenses?search=a&search=b');
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.search);

    const summary = await request(app).get('/api/expenses/summary?month=2026-12&month=2026-11');
    assert.equal(summary.status, 400);
  });

  test('page is capped, and unknown sort values are rejected', async () => {
    await request(app).get('/api/expenses?page=100000000000000000000').expect(400);
    await request(app).get('/api/expenses?page=1001').expect(400);
    await request(app).get('/api/expenses?page=1000').expect(200);
    await request(app).get('/api/expenses?sort=__proto__').expect(400);
  });

  test('overly long search is rejected', async () => {
    await request(app).get(`/api/expenses?search=${'a'.repeat(101)}`).expect(400);
  });

  test('unexpected errors return a generic 500 message without internal details', async () => {
    const original = Expense.find;
    Expense.find = () => {
      throw new Error('secret internal detail');
    };
    const errorLog = console.error;
    console.error = () => {}; // keep test output clean
    try {
      const res = await request(app).get('/api/expenses');
      assert.equal(res.status, 500);
      assert.equal(res.body.error.message, 'Internal server error');
      assert.doesNotMatch(JSON.stringify(res.body), /secret/);
    } finally {
      Expense.find = original;
      console.error = errorLog;
    }
  });
});
