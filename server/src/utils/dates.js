// All dates are stored at UTC midnight, so month ranges are computed in UTC too.

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

// "2026-12" -> { start: 2026-12-01T00:00Z, end: 2027-01-01T00:00Z } (end is exclusive)
function monthRange(month) {
  const [year, m] = month.split('-').map(Number);
  return {
    start: new Date(Date.UTC(year, m - 1, 1)),
    end: new Date(Date.UTC(year, m, 1)),
  };
}

// "2026-12", 3 -> ["2026-10", "2026-11", "2026-12"]
function previousMonths(month, count) {
  const [year, m] = month.split('-').map(Number);
  const result = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(year, m - 1 - i, 1));
    result.push(d.toISOString().slice(0, 7));
  }
  return result;
}

module.exports = { currentMonth, monthRange, previousMonths };
