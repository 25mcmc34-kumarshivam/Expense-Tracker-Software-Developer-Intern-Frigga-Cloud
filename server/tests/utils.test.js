const assert = require('node:assert/strict');
const { test, mock } = require('node:test');
const { currentMonth, monthRange, previousMonths } = require('../src/utils/dates');
const { parseDateOnly } = require('../src/middleware/validate');

// Freeze "now" using node:test's built-in timer mocks instead of replacing the
// global Date class by hand.
function withFixedDate(isoDate, callback) {
  mock.timers.enable({ apis: ['Date'], now: new Date(isoDate) });
  try {
    callback();
  } finally {
    mock.timers.reset();
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;
const daysInMonth = (month) => {
  const { start, end } = monthRange(month);
  return (end - start) / DAY_MS;
};

test('currentMonth returns the current UTC month across a year boundary', () => {
  withFixedDate('2027-12-31T23:59:59.000Z', () => {
    assert.equal(currentMonth(), '2027-12');
  });
  withFixedDate('2028-01-01T00:00:00.000Z', () => {
    assert.equal(currentMonth(), '2028-01');
  });
});

test('monthRange uses an exclusive first-of-next-month boundary across years', () => {
  const { start, end } = monthRange('2027-12');

  assert.equal(start.toISOString(), '2027-12-01T00:00:00.000Z');
  assert.equal(end.toISOString(), '2028-01-01T00:00:00.000Z');
});

test('monthRange accounts for leap years', () => {
  // Checking only the end date (March 1) would pass even if leap years were wrong,
  // so check the length of February instead.
  assert.equal(daysInMonth('2028-02'), 29);
  assert.equal(daysInMonth('2027-02'), 28);
  assert.equal(daysInMonth('2000-02'), 29); // divisible by 400 -> leap year
  assert.equal(daysInMonth('2100-02'), 28); // divisible by 100 but not 400 -> not a leap year
  assert.equal(daysInMonth('2027-12'), 31);
});

test('previousMonths returns chronological months across a year boundary', () => {
  assert.deepEqual(previousMonths('2028-01', 3), ['2027-11', '2027-12', '2028-01']);
});

test('previousMonths handles a zero count', () => {
  assert.deepEqual(previousMonths('2028-01', 0), []);
});

test('parseDateOnly accepts a leap day only in a leap year', () => {
  assert.equal(parseDateOnly('2028-02-29').toISOString(), '2028-02-29T00:00:00.000Z');
  assert.equal(parseDateOnly('2027-02-29'), null);
  assert.equal(parseDateOnly('2000-02-29').toISOString(), '2000-02-29T00:00:00.000Z');
  assert.equal(parseDateOnly('2100-02-29'), null);
});

test('parseDateOnly rejects invalid and non-date inputs', () => {
  for (const value of [
    '2028-02-30',
    '2028-13-01',
    '2028-2-09',
    '',
    null,
    undefined,
    20280229,
  ]) {
    assert.equal(parseDateOnly(value), null, `expected ${String(value)} to be rejected`);
  }
});
