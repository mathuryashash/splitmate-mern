# Code0 usage log

SplitMate was built with Code0 (CodeZero by Frigga, VS Code extension v2.3.4) using GitHub Copilot as the model provider.

Workflow for every step:
1. Describe the task in the Code0 chat.
2. Code0 reads the repo and writes a plan.
3. I review the plan and either ask for changes or approve it.
4. Code0 builds it in Coffee mode. In this mode it runs only the verification commands listed in the plan and reports every decision it made on its own.
5. I check the result myself before committing.

The plans Code0 wrote, and screenshots of its chat for each step, are in `docs/code0/`.

---

## 1. Backend design
- **Prompt:** "Read the repo and the spec in PLAN.md. Propose the Mongoose models, REST endpoints, validation and folder layout for SplitMate, storing money as integer paise. No code yet."
- **What Code0 did:**
  - Read the spec, the Express skeleton, the existing tests and the Vite config. Its plan-mode guard blocked one shell command (`git status`), so it switched to read-only tools.
  - Proposed Group (members embedded), Expense (with a `shares` array) and Settlement models.
  - Proposed 9 endpoints, express-validator rules, and a pure `services/balance.js` for the money logic, plus a test list.
- **Where I stepped in:** two changes before approving:
  1. The API tests had to use their own database (`frigga_app_test`) and drop it afterwards. Otherwise a test run could wipe real data.
  2. Equal splits needed a fixed rounding rule (leftover paise go to the first selected members), with a test that ₹100 split three ways is 3334 + 3333 + 3333 paise.

  Code0 revised the plan and split it into 4 tasks.
- **How I verified it:** read the revised plan against the spec, checking that shares must add up to the total, that payers and participants must be group members, and that unknown IDs return 404.
- **Outcome:** approved plan with 4 tasks (`docs/code0/plan_1_backend_design.md`).

## 2. Backend build
- **Prompt:** approve the plan, then Coffee mode → Run all.
- **What Code0 did:** in about 7 minutes, wrote:
  - 3 models, 3 validator files, 5 controllers and the routes;
  - the balance service (`splitEqually`, `computeBalances`, `suggestSettlements`);
  - a guarded test-database helper and 17 tests.

  Its report listed the choices it made alone, such as allowing a ₹0 share when a tiny amount is split many ways, and text length limits.
- **Where I stepped in:** the first run stopped before verifying. The plan's only allowed command was `npm test`, but there was no `package.json` at the repo root. Code0 correctly refused to run a command outside the plan and reported this instead of working around it. I added a root `package.json` whose `test` script runs the server tests, then re-ran.
- **How I verified it:**
  - `npm test`: 17/17 passed.
  - Read `balance.js` and the settlement controller line by line.
  - Checked that the test database is dropped after a run.
  - Ran my own API walkthrough against the dev server: create a group, add expenses, check balances, record a payment, try an overpayment, send bad IDs and bad amounts.
- **Outcome:** backend committed. The walkthrough turned up two bugs (step 3).

## 3. Fixing bugs from my manual test
- **Prompt:** "I tested the API by hand and found two problems. Fix them with a regression test for each." The prompt included exact repro requests:
  1. An expense sent without `splitType` was rejected with 400, but the spec says it should default to an equal split.
  2. Members sent as objects (`[{"name":"Asha"}]`) produced "Invalid value" for each member plus a misleading "names must be unique".
- **What Code0 did:** made the equal split the default in the validator and controller. Changed member validation to return one clear message ("Each member must be a name (string)") and to skip the uniqueness check when the types are wrong. Added 2 regression tests.
- **Where I stepped in:** found both bugs. Code0's own tests had passed because they always sent `splitType` and always used strings.
- **How I verified it:** `npm test` 19/19, then re-ran both repro requests against a restarted server. Both now behave correctly.
- **Outcome:** fixed, with regression tests.

## 4. React frontend
- **Prompt:** describe the screens:
  - Home: create a group, open one by link or ID, recent groups.
  - Group page: Expenses, Balances and Activity tabs, plus an invite link.

  Also the rules: work in rupees in the UI but always send integer paise, show field errors next to their inputs, give every request a loading state and an error state, use small components, and add unit tests for the money helpers.
- **What Code0 did:** planned and built:
  - the `api.js` client;
  - `utils/money.js`, which converts rupees to paise from the typed decimal string, with no floating-point maths;
  - the Home and Group pages and the expense form (equal or exact split);
  - the balances panel with "Record payment", and the activity feed;
  - responsive CSS and Vitest tests.
- **Where I stepped in:** before approving, I fixed two things in its plan:
  1. It relied on installing Vitest, but installing packages wasn't an allowed command, so I installed it myself.
  2. Its test script was plain `vitest`, which starts watch mode and would never exit, hanging the verification step. Code0 changed it to `vitest run`.
- **How I verified it:** client tests, build and server tests all passed. Then a full headless-browser walkthrough:
  - create a group;
  - equal and exact expenses, including an exact split that doesn't add up;
  - a 3-decimal amount and a zero amount (both rejected with clear messages);
  - edit and delete;
  - balances, then recording a payment;
  - activity, recent groups, and opening a group by link;
  - unknown and malformed group IDs;
  - a 390px phone viewport.

  I checked the balances by hand after every change; they were correct to the paisa each time.
- **Outcome:** the full flow works. The walkthrough found two UI issues (step 5).

## 5. UI polish from the browser walkthrough
- **Prompt:** "Two UI bugs:
  1. On a 390px phone screen, the 'Split method' radio buttons are centred and spread far apart.
  2. Invalid group IDs show the raw API text 'Validation failed'; show 'That doesn't look like a SplitMate group link or ID.' instead, but keep 'Group not found' for well-formed IDs that don't exist. Do the mapping in one place."
- **What Code0 did:** moved the message mapping into the shared `getApiError` helper in `api.js`, which both pages already use. Fixed the layout of the split-method controls at narrow widths. Added regression tests.
- **Where I stepped in:** found both issues in the walkthrough (screenshot review plus the malformed-ID checks). I asked for the mapping in one place, so the two pages couldn't drift apart.
- **How I verified it:** re-ran the client tests, build and server tests, re-checked the 390px layout and the bad-ID messages in the browser.
- **Outcome:** fixed.

---

## Takeaways
- **Code0 is strongest when the plan is specific.** Wherever the spec was precise (paise, rounding, error shape), its output was right first time. Both backend bugs sat exactly where the spec left room for interpretation.
- **Coffee mode's command allow-list works.** It stopped Code0 from improvising, which is why the plan's verification commands had to be correct before approval.
- **Code0's own tests pass on the inputs it expects.** Testing by hand with inputs it hadn't anticipated (a missing optional field, wrong types, malformed IDs, a phone-width screen) found every real bug in this project.
