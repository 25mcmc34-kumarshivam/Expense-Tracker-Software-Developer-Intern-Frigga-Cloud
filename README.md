# Expense Tracker (MERN)

A full-stack personal expense tracker built with **MongoDB, Express.js, React and Node.js**.

**Problem it solves:** students and young professionals often lose track of small daily spends (food, travel, recharges, subscriptions) and only notice at the end of the month that they went over budget. This app makes it quick to log expenses, see where the money goes by category, compare months, and get a clear warning when a monthly budget is close to being exceeded.

![Dashboard](docs/screenshots/dashboard.jpg)

---

## Features

- **Add, edit and delete expenses**: title, amount, category, date and an optional note.
- **Monthly view**: switch months with ‹ › and see only that month's expenses.
- **Search, filter and sort**: search by title (debounced, case-insensitive), filter by category, and sort by date or amount.
- **Pagination**, handled on the server.
- **Monthly budget**: set, edit or remove a budget per month. A progress bar turns green, amber (≥ 80%) or red (≥ 100%) and shows the amount left or over.
- **Summary cards**: total spent, number of expenses and top category.
- **Category breakdown**: spending per category with its percentage of the month.
- **6-month trend chart**: a plain CSS bar chart with no chart library.
- **Validation in two places**: instant checks in the form, plus strict validation on the server with per-field error messages shown next to the inputs.
- **Error handling**: consistent JSON error format, 404s for unknown routes and ids, clear messages for malformed JSON and an unreachable backend, and toast notifications.
- **Responsive layout** for desktop and mobile.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, plain CSS |
| Backend | Node.js (≥ 18), Express 5 |
| Database | MongoDB with Mongoose 9 |
| Testing | Node's built-in test runner (`node:test`), Supertest, mongodb-memory-server |
| Dev tools | VS Code, **Code0 VS Code extension**, nodemon, Git/GitHub |

## Architecture

```
React (Vite, :5173) ──fetch /api/*──► Express API (:5000) ──Mongoose──► MongoDB
       │                                   │
  components/ + hooks/            routes → validate middleware → controllers → models
                                           └──────── errors ────────► errorHandler
```

```
expense-tracker/
├── server/
│   ├── src/
│   │   ├── app.js                 # Express app (routes + middleware), no listen(); used by tests
│   │   ├── server.js              # Starts the server, connects to MongoDB, graceful shutdown
│   │   ├── seed.js                # Sample data (npm run seed)
│   │   ├── config/                # db connection, shared constants (categories)
│   │   ├── models/                # Expense, Budget (Mongoose schemas + indexes)
│   │   ├── routes/                # /api/expenses, /api/budgets
│   │   ├── controllers/           # Request handlers, aggregation for the summary
│   │   ├── middleware/            # validate.js (input validation), errorHandler.js
│   │   └── utils/                 # ApiError, date helpers
│   └── tests/
│       ├── api.test.js            # 28 API + database tests
│       └── utils.test.js          # 7 unit tests for date helpers
└── client/
    └── src/
        ├── App.jsx                # Page state: month, filters, page, editing item
        ├── api/client.js          # fetch wrapper; converts error responses into ApiError
        ├── hooks/useApi.js        # Data loading with loading/error state + AbortController
        ├── components/            # ExpenseForm, ExpenseList, Filters, SummaryCards, charts…
        └── utils/format.js        # Currency/date formatting (UTC-safe)
```

**Design decisions**

- **`app.js` is separate from `server.js`**, so tests can import the app and call it with Supertest without opening a port.
- **Validation lives in middleware.** It whitelists fields (unknown fields are dropped), trims text, rounds amounts to 2 decimals, and rejects impossible dates (e.g. `2026-02-30`) and future dates. The Mongoose schema enforces the same rules again as a second line of defence.
- **Dates are stored at UTC midnight.** Month ranges and display formatting also use UTC, so an expense never shows up on the wrong day or in the wrong month because of the browser's time zone.
- **The summary uses MongoDB aggregation** (`$group` by category and by month), so totals are calculated in the database rather than in JavaScript.
- **Search input is escaped before it becomes a regex**, so input like `(party` is matched literally and can't break the query.
- **`useApi` cancels stale requests** with `AbortController`. When you switch months quickly, an old slow response can't overwrite the new one.
- **Indexes** on `date` and `{category, date}` match the most common queries.

## REST API

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | API + database status |
| GET | `/categories` | List of allowed categories |
| GET | `/expenses?month=YYYY-MM&category=&search=&sort=&page=&limit=` | List with filters and pagination. `sort` is one of `date_desc`, `date_asc`, `amount_desc`, `amount_asc` |
| GET | `/expenses/summary?month=YYYY-MM` | Total, count, by-category breakdown, budget status and 6-month trend |
| GET | `/expenses/:id` | Get one expense |
| POST | `/expenses` | Create `{ title, amount, category, date: "YYYY-MM-DD", note? }` |
| PUT | `/expenses/:id` | Update (same body as create) |
| DELETE | `/expenses/:id` | Delete (204) |
| GET | `/budgets/:month` | Get a month's budget (or `null`) |
| PUT | `/budgets/:month` | Create or update `{ limit }` |
| DELETE | `/budgets/:month` | Remove the budget |

Errors always use this shape:

```json
{ "error": { "message": "Validation failed", "details": { "amount": "Amount must be greater than 0" } } }
```

Status codes: `400` for validation errors, bad ids, malformed JSON or bad query parameters; `404` for an unknown route or id; `413` for a body over 10 KB; `500` for an unexpected error, which is logged on the server with only a generic message sent to the client.

## Setup and installation

**Prerequisites:** Node.js 18+ and npm. MongoDB is **optional** for trying the app (see Option A).

```bash
git clone https://github.com/25mcmc34-kumarshivam/Expense-Tracker-Software-Developer-Intern-Frigga-Cloud.git
cd Expense-Tracker-Software-Developer-Intern-Frigga-Cloud

cd server && npm install
cd ../client && npm install
```

## Running the application

Open two terminals.

### Option A: quick start, no MongoDB needed

```bash
# terminal 1
cd server
npm run dev:memory     # starts an in-memory MongoDB and loads sample data (not saved on exit)

# terminal 2
cd client
npm run dev            # open http://localhost:5173
```

### Option B: with your own MongoDB (local or Atlas)

```bash
cd server
cp .env.example .env   # then set MONGO_URI in .env
npm run seed           # optional: load sample data (replaces existing data)
npm run dev            # API on http://localhost:5000 (auto-restarts on change)
```

Then, in another terminal, `cd client && npm run dev`.

| Script (server) | Purpose |
|---|---|
| `npm run dev` | Start the API with nodemon using `MONGO_URI` |
| `npm run dev:memory` | Start the API with an in-memory DB and sample data |
| `npm start` | Start the API (production) |
| `npm run seed` | Load sample data into `MONGO_URI` |
| `npm test` | Run the API test suite |

| Script (client) | Purpose |
|---|---|
| `npm run dev` | Vite dev server; proxies `/api` to `localhost:5000` |
| `npm run build` | Production build into `client/dist` |

## Testing

```bash
cd server
npm test
```

There are 35 tests: 28 API tests that run against a throwaway in-memory MongoDB, and 7 unit tests for the date helpers. They cover:

- **Create**: the record is saved in the DB; text is trimmed, the amount rounded and unknown fields dropped; missing or invalid fields return 400 with per-field details; future dates and malformed JSON are rejected.
- **Read / update / delete**: a valid id works, an unknown id returns 404, an invalid id returns 400; a rejected update leaves the record unchanged; deleting twice returns 404.
- **List**: month filter, category filter, case-insensitive search including special characters, sorting, pagination metadata, and invalid query parameters.
- **Summary and budget**: category totals and percentages, budget over-spend (negative remaining), months with no data filled with 0, budget upsert without duplicates, and validation.
- **Edge cases** from the Code0 bug-hunt review: oversized body returns 413, huge budget values are rejected, booleans and arrays are not accepted as numbers, and a bad month is a 400 on every budget route.
- **Date helpers** (unit tests): month ranges across December→January, leap years including the century rule (2000 vs 2100), and rejection of impossible dates like `2027-02-29`, with "now" frozen using `mock.timers`.
- **Security** (from the Code0 security review): repeated query keys, oversized pages and unknown sort values are rejected with 400, and unexpected 500 errors never expose internal messages.

**Manual end-to-end checks in the browser:** empty-form validation messages, adding an expense (summary, category breakdown and toast update), search, editing (row highlight, form pre-filled, amount updated), and deleting (totals recalculated).

### Bugs found and fixed during testing

1. **The expense list crashed with a blank page.** The first version of `useApi` returned `response.data`, which threw away the `pagination` object that `ExpenseList` reads. I fixed it by having the hook return the full response body, with each caller picking what it needs.
2. **`npm --prefix server run dev:memory` tried to download an 880 MB MongoDB binary**, and `.env` was not loaded, when started from another folder. Both paths were resolved relative to the current working directory. They are now resolved relative to `server/src`.
3. **The debounced search and the toast timer restarted on every parent render**, because new callback functions were created each render. Fixed with `useCallback`.
4. **On small screens, clicking Edit did nothing visible**, because the form was off-screen. The form now scrolls into view when editing starts.
5. **Budget validation accepted non-numbers and huge values.** `Number(true)` is 1 and `Number([5])` is 5, so these were saved as budgets, and `1e307` overflowed to `Infinity` when rounded. This was found with Code0's Bug Hunter (see below) and fixed with a strict `toNumber()` helper and a maximum limit.
6. **Repeated query keys crashed the list endpoint.** `?search=a&search=b` arrives as an array, so `search.trim()` threw and returned a 500 that included the internal error text. Query parameters are now required to be single strings, and 500 responses are always generic. This was found with Code0's Security Reviewer.

## Known limitations

- There's no user authentication: it is a single-user app, and all data is shared. To reduce exposure, the API listens on `127.0.0.1` only by default. Set `HOST=0.0.0.0` only when deploying behind proper access control.
- There's one currency (INR) and a fixed category list; custom categories are not supported.
- Dates have day precision only (no time of day), and future-dated expenses are not allowed.
- `dev:memory` data is lost when the server stops.
- The frontend has no automated component tests; it was tested manually. Backend tests cover the API and database.
- Deletion uses the browser's `confirm()` dialog, and there's no undo.

## AI development experience: Code0

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) (CodeZero) with GitHub Copilot as the AI provider. I used its Chat, plus its specialist agents (Bug Hunter, Security Reviewer, Test Writer), to understand the codebase, review it and extend it. Every finding was reproduced or checked before I changed any code, and each task is a separate commit.

### Tasks where Code0 was used

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|---|---|---|---|
| 1 | **Tracing the "Add expense" flow end to end** (CodeZero Chat, Copilot provider) | Traced the request across 9 files in about 1 minute, from `ExpenseForm.handleSubmit` → `App.handleSave` → `api/client.js` → route → `validateExpenseBody` → `createExpense` → `Expense` model, plus the error path back to the form fields. It also flagged an unrelated uncommitted change. | Opened each file and function it named. Found 3 inaccuracies: it said "$10,000,000" (the app uses ₹), listed `App` before `ExpenseForm`, and **missed the Vite dev proxy** (`vite.config.js`, `/api` → `:5000`) and the CORS middleware. | Confirmed that validation runs on both client and server and that API errors map to form fields. No code change needed. [Screenshot](docs/screenshots/code0-task1.png) |
| 2 | **Bug hunt on validation and error handling** (Bug Hunter agent) | Spawned its Bug Hunter agent on `validate.js` and `errorHandler.js`. It reported 4 edge cases with example requests: oversized body returning 500, budget `1e307` overflowing to Infinity, `limit: true` accepted as 1, and DELETE with a bad month returning 404. | Sent every example request to the API. **3 were real, 1 was a false alarm**: oversized bodies already return 413, because Express sets `statusCode`. I also found a case it missed: `limit: [5]` (an array) was accepted too. | Added a `toNumber()` helper, a `MAX_AMOUNT` cap and a `validateMonthParam` middleware via `router.param`, plus 5 regression tests (24/24 passing). [Screenshot](docs/screenshots/code0-task2-bughunt.png) |
| 3 | **Security review of the API** (Security Reviewer agent) | Reviewed `server/src` for NoSQL/regex injection, body size, CORS and error leaks. It confirmed injection was already prevented (body allowlist, escaped regex) and reported no auth with possible network exposure, unbounded `page`, a 500 on repeated `?search=` keys that leaks the internal error text, and the oversized body returning 500. | Reproduced every finding. 3 were real, but **the 413 claim was a false alarm again** (Code0 repeated its Task 2 mistake). I also checked the server was reachable on my LAN IP. | Bound the server to `127.0.0.1` by default (`HOST` env) and confirmed the LAN IP is refused. Added strict query validation (single values, page ≤ 1000, search ≤ 100 chars, known sort keys) and generic 500 messages. 4 new tests (28/28). [Screenshot](docs/screenshots/code0-task3-security.png) |
| 4 | **Unit tests for date helpers** (Test Writer agent) | Read the existing tests to match their style, then wrote `tests/utils.test.js`: 7 tests for `currentMonth`, `monthRange`, `previousMonths` and `parseDateOnly` (December→January boundaries, leap days, invalid inputs). It ran them itself: 7 passed. | Reviewed each assertion. I suspected the leap-year test was weak, then **disproved that myself** by temporarily breaking `monthRange`: the test still caught it. Replaced its hand-written global `Date` override with node:test's built-in `mock.timers`, and added century leap-year cases (2000 / 2100). | 7 new unit tests; `npm test` 35/35 passing. [Screenshot](docs/screenshots/code0-task4-tests.png) |
| 5 | **Frontend code-quality / accessibility review** (Chat) | Reviewed all of `client/src` for re-renders, duplication and accessibility. It added item-specific `aria-label`s ("Edit Movie tickets") to list buttons, `role="alert"` on errors, and `aria-invalid`/`aria-describedby` on inputs. It said no re-render fix was needed, and ran the build. | Checked the result in the browser's accessibility tree: the error text was still **inside the `<label>`**, so each input's name became "Title Title is required" and the error would be read twice. The per-input `{...fieldAccessibility()}` spread was also repeated 5 times. | Kept the labels and alerts. Moved the error outside the label and made the shared `field()` helper wire up `id`/`htmlFor`/aria with `cloneElement` + `useId`. Verified the build, the accessibility tree and the add/edit flow. [Screenshot](docs/screenshots/code0-task5-refactor.png) |

### Takeaways

- **What worked well:** the specialist agents found real issues I had missed: budget values that overflow to `Infinity`, booleans accepted as numbers, a 500 that leaked internal error text, a server listening on all network interfaces, and inaccessible duplicate button names. The Test Writer matched the existing test style without being told.
- **What needed correcting:** Code0 claimed twice (Bug Hunter and Security Reviewer) that oversized bodies return 500. Testing showed 413 both times, so I added a regression test to settle it. The flow trace missed the Vite dev proxy, and the accessibility refactor introduced a double-announced error. Its output was a strong starting point, but not something to merge unchecked.
- **How I worked with it:** reproduce every reported bug with a real request before fixing it, add a test for every fix (19 → 35 tests), and check UI changes in the browser and its accessibility tree.
- **Feedback on the tool:** the agent hand-off (Chat → Bug Hunter / Security Reviewer / Test Writer) and the visible tool-call log made it easy to see what it had actually read. It would help if a repeated false claim, like the 413 one, were caught from the diary or from existing tests.

## License

MIT
