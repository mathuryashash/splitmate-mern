# SplitMate backend: shared-expense ledger

## Context

SplitMate needs a small REST API for group expenses and settlements, with money represented exactly in integer paise and balances derived from the ledger. This plan follows `_planning/PLAN.md` and the existing Express 5, Mongoose, `express-validator`, and `node:test`/Supertest setup; no application code is changed until this plan is approved.

## Approach

Use three Mongoose models under `server/src/models/`. `Group` stores a trimmed `name`, `members: [{ _id, name }]` (Mongoose-generated member ObjectIds), and timestamps. `Expense` stores `group`, trimmed `description`, positive safe-integer `amountPaise`, `paidBy` (member ObjectId), `splitType: 'equal' | 'exact'`, `shares: [{ member, amountPaise }]`, and `date`; index by `{ group: 1, date: -1 }`. `Settlement` stores `group`, `from`, `to`, positive safe-integer `amountPaise`, and `date`, also indexed by group/date. All API money fields use integer paise; the client converts INR input to paise before sending it.

Expose these routes, mounted from `server/src/app.js`:

| Method and path | Behavior |
| --- | --- |
| `POST /api/groups` | Create a group with its 2–20 members; return the group. |
| `GET /api/groups/:id` | Return group details, including embedded member IDs. |
| `GET /api/groups/:id/expenses` | List group expenses, newest first. |
| `POST /api/groups/:id/expenses` | Add an expense; default an omitted member list to all group members and split equally unless exact shares are supplied. |
| `PUT /api/groups/:id/expenses/:expenseId` | Replace/update an expense after validating its full resulting state. |
| `DELETE /api/groups/:id/expenses/:expenseId` | Delete the expense and return success. |
| `GET /api/groups/:id/balances` | Return `{ balances: [{ member, netPaise }], suggestions: [{ from, to, amountPaise }] }`. |
| `POST /api/groups/:id/settlements` | Record a payment and return the settlement; balances are recomputed from the ledger. |
| `GET /api/groups/:id/activity` | Return expenses and settlements together, newest first. |

Place route modules in `server/src/routes/{groupRoutes,expenseRoutes,balanceRoutes,settlementRoutes,activityRoutes}.js`; controllers in `server/src/controllers/{groupController,expenseController,balanceController,settlementController,activityController}.js`; schemas in `server/src/models/{Group,Expense,Settlement}.js`; request chains in `server/src/validators/{groupValidators,expenseValidators,settlementValidators}.js`; and pure ledger functions in `server/src/services/balance.js`. Keep shared request-validation response handling in `server/src/middleware/validateRequest.js`, reusing the existing `errorHandler.js`. `balance.js` exports `splitEqually`, `computeBalances`, and `suggestSettlements`; equal splits allocate leftover paise deterministically to the first selected members in selected-member order (for Rs 100 or 10000 paise across three members: `3334, 3333, 3333`), and settlement suggestions greedily pair largest debtors and creditors.

Validation rules: trim and require group/member names and expense descriptions; enforce 2–20 members and case-insensitive unique names within a group. Require syntactically valid Mongo IDs (malformed IDs are 400; valid but missing group/expense IDs are 404). Require each referenced member to belong to the requested group, reject duplicate share members, require a non-empty participant list, and require every amount to be a positive safe integer in paise. Equal shares must be computed server-side and sum exactly to the expense total; exact shares must be supplied and sum exactly to the total. For settlements, require distinct in-group members and reject payments exceeding the current amount owed by `from` or receivable by `to`. Return 400 with field-level details for request/schema validation errors, consistent with the existing error middleware.

Balances are derived, not stored: for each member, net is expenses paid minus expense shares owed, plus settlements paid minus settlements received. Suggestions use this net and do not mutate the ledger. Editing/deleting an expense after a settlement may change the resulting net balance; retain settlement history and calculate the new balance from all current ledger entries rather than silently rewriting settlements.

## Risks

There is no authentication in v1, so anyone with a group ID can view and change its ledger; IDs are effectively shareable access links. Expense edits/deletes can change balances after a payment was recorded, as described above. Keep auth, currency support, percentages, receipts, and notifications out of scope.

## Verification

Put shared API-test setup in one helper under `server/tests/helpers/`. It connects Mongoose to `process.env.MONGO_URI_TEST || 'mongodb://localhost:27017/frigga_app_test'`, exports setup/teardown hooks used by every API test, and drops the test database after the test run before disconnecting. The setup and teardown guard against the dev database: it must never connect to or drop `frigga_app`, and the test helper rejects either URI or connected database name if it resolves to `frigga_app`.

Add pure unit tests for equal-split remainder allocation, zero-sum balances, settlement application, and the at-most-n−1 transfer property, including a three-way Rs 100 split that asserts `[3334, 3333, 3333]` paise in selected-member order. Add Supertest coverage for group creation/read, expense CRUD and membership/share validation, balance calculation, settlement recording, activity ordering, malformed IDs, and missing resources. Run `npm test` from `server/`; API tests use only the isolated test database and never touch `frigga_app`. Confirm the existing health, unknown-route, and malformed-JSON tests continue passing.
