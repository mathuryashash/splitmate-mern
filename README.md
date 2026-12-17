# SplitMate

Split shared expenses in a group and settle up with the fewest payments.

Built for flatmates, hostel rooms and trip groups that lose track of who paid for what. Each group has one ledger. SplitMate works out every person's net balance and the shortest list of "A pays B ₹X" transfers that clears all debts.

Built with the MERN stack (MongoDB, Express, React, Node) using the **Code0** VS Code extension. See [How Code0 was used](#how-code0-was-used).

## Demo

[![SplitMate demo (80 s): click to play](docs/demo_poster.png)](docs/demo.mp4)

**[▶ Watch the 80-second demo](docs/demo.mp4)**. It covers:
- creating a group;
- equal and exact splits;
- validation;
- balances and the settle-up suggestions;
- recording a payment;
- the activity feed;
- editing an expense.

## Features

- **Groups:** create a group with 2 to 20 members and share it with an invite link. No sign-up is needed; anyone with the link can open it.
- **Expenses:** add, edit and delete expenses. Split equally among selected members, or enter an exact amount for each person.
- **Balances:** each member's net position (gets back / owes / settled up).
- **Settle up:** suggests the fewest payments that clear the group (at most n−1), and "Record payment" stores a payment and updates balances immediately.
- **Activity:** expenses and payments, newest first.
- **Recent groups:** remembered in the browser, so you can jump back without the link.
- **Validation:** on both sides. The API returns field-level errors and the form shows each one next to the input it belongs to.
- **Exact money:** all amounts are stored as whole paise (₹1 = 100 paise), never floating-point rupees. Equal splits that don't divide evenly give the leftover paise to the first selected members, so shares always add up to the total (₹100 ÷ 3 = ₹33.34 + ₹33.33 + ₹33.33).
- **Responsive:** works on phone-width screens.

## Tech stack

| Layer | Tools |
|---|---|
| Database | MongoDB 7 with Mongoose 9 |
| API | Node 22, Express 5, express-validator |
| Client | React 19, Vite, React Router 7, Axios, plain CSS |
| Tests | `node:test` + Supertest (API, against a separate test database); Vitest (client) |
| AI tooling | Code0 (CodeZero by Frigga) in VS Code, with GitHub Copilot as the model provider |

## Architecture

```
client/ (React, Vite :5173)            server/ (Express :5000)                MongoDB
  pages/Home.jsx   create/open group     routes/groupRoutes.js                 groups
  pages/Group.jsx  tabs                   -> validators/* (express-validator)   expenses
  components/*     forms, panels          -> controllers/*                      settlements
  api.js           all HTTP calls  --/api-->  -> services/balance.js (pure logic)
  utils/money.js   rupees <-> paise       -> models/* (Mongoose)
                                          middleware/errorHandler.js (one JSON error shape)
```

- **Thin controllers, pure core.** The money logic lives in `server/src/services/balance.js` as pure functions (`splitEqually`, `computeBalances`, `suggestSettlements`). It has no Express or Mongo dependencies, so it is unit-tested directly.
- **Settle-up algorithm.** Members are split into creditors and debtors by net balance. The largest debtor repeatedly pays the largest creditor the smaller of the two amounts until everyone is at zero. Each step clears at least one person, so a group of n people needs at most n−1 payments.
- **Balances are derived, not stored.** Net balance = what you paid − your shares + payments you made − payments you received. This is recomputed from expenses and settlements on each request, so editing or deleting an expense can never leave a stale total.
- **One error shape.** Every failure returns `{ error, details? }` with a proper status code: 400 for validation (with `details: [{ field, message }]`), 404 for unknown groups or expenses, 400 for malformed JSON.

### API

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/groups` | Create a group `{ name, members: ["Asha", "Ravi"] }` |
| GET | `/api/groups/:id` | Get a group |
| GET / POST | `/api/groups/:id/expenses` | List / add expenses |
| PUT / DELETE | `/api/groups/:id/expenses/:expenseId` | Edit / delete an expense |
| GET | `/api/groups/:id/balances` | Net balances + settle-up suggestions |
| POST | `/api/groups/:id/settlements` | Record a payment `{ from, to, amountPaise }` |
| GET | `/api/groups/:id/activity` | Expenses and payments, newest first |
| GET | `/api/health` | Health check |

Expense body: `{ description, amountPaise, paidBy, splitType?: "equal" | "exact", participants?, shares? }`. If `splitType` is omitted, the expense is split equally across all members.

## Running it locally

Requirements: Node 22+, and MongoDB on `localhost:27017`. The repo includes a compose file for MongoDB:

```bash
docker compose up -d      # MongoDB 7 on :27017
```

Then:

```bash
git clone https://github.com/mathuryashash/splitmate-mern.git
cd splitmate-mern
npm --prefix server install
npm --prefix client install
cp server/.env.example server/.env      # PORT, MONGO_URI, CLIENT_ORIGIN

npm run dev:server    # API on http://localhost:5000
npm run dev:client    # app on http://localhost:5173 (in a second terminal)
```

### Tests

```bash
npm test                      # API + unit tests (server)
npm --prefix client run test  # client tests
npm run build                 # production build of the client
```

The API tests use their own database (`frigga_app_test`, or `MONGO_URI_TEST`) and drop it afterwards, so they never touch your dev data. Current results from a fresh clone: 19 server tests pass, 7 client tests pass, and the build succeeds.

Covered by tests:
- paise rounding;
- zero-sum balances;
- settle-up producing at most n−1 payments;
- a full create → expense → balance → settle flow;
- expense edit and delete;
- overpayment and self-payment rejection;
- validation errors and 404s;
- malformed JSON;
- rupee ↔ paise conversion.

## Screenshots

| | |
|---|---|
| Home: create or open a group ![](docs/screenshots/01_home.png) | Expenses ledger ![](docs/screenshots/04_expenses.png) |
| Balances and settle-up ![](docs/screenshots/05_balances.png) | After recording a payment ![](docs/screenshots/06_after_payment.png) |
| Activity feed ![](docs/screenshots/07_activity.png) | Mobile ![](docs/screenshots/08_mobile.png) |

## How Code0 was used

All feature code was written by Code0, driven from its chat panel in plan mode, then built in Coffee mode (Code0 runs the approved tasks and only the approved verification commands). I wrote the spec, reviewed every plan before approving it, tested the result by hand, and sent back what was wrong. The full log, with each prompt, plan and intervention, is in [docs/CODE0_LOG.md](docs/CODE0_LOG.md).

In short:

1. **Backend design.** Code0 read the spec and skeleton and proposed models, endpoints and validation. Before approving, I added a separate test database and a fixed paise-rounding rule with a test for it.
2. **Backend build.** Code0 wrote the models, validators, controllers, balance service and 17 tests. I unblocked a verification command it wasn't allowed to run, reviewed the core logic, and ran my own API walkthrough.
3. **Bug fixes.** My walkthrough found 2 bugs (missing default split; a confusing validation message). Code0 fixed both, with regression tests.
4. **Frontend.** Code0 planned and built the React client. I corrected its test setup before approval (watch mode would have hung).
5. **UI polish.** A browser walkthrough found a broken mobile layout and a raw "Validation failed" message for bad links. Code0 fixed both.

## Known limitations

- No accounts. Anyone with a group link can view and edit it; the link is the access control.
- Single currency (INR). There are no percentage splits, receipts or notifications.
- Members can't be renamed or removed after a group is created.
- No pagination on the expense and activity lists (fine at group scale).
