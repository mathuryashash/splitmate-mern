# SplitMate React frontend

## Context

The backend API is complete; the client is still the Vite starter screen. This plan replaces it with the requested responsive expense-sharing UI, while keeping all API calls in one module and converting rupee input to integer paise at the boundary.

## Approach

Build on the installed React Router, Axios, and Vitest dependencies, Vite `/api` proxy, and existing client package. Do not install packages. Set the client `test` script to exactly `vitest run`; configure Vitest through `client/vite.config.js` and add `client/src/utils/money.test.js`. Implement `client/src/utils/money.js` with string-based rupees-to-paise parsing (accept up to two decimal places, reject invalid/over-precision values without float arithmetic) and paise-to-rupee display formatting.

Centralize all HTTP requests in `client/src/api.js`: create/get groups, list/create/update/delete expenses, get balances, record settlements, and get activity. Return the backend's `{ group }`, `{ expenses }`, `{ expense }`, `{ balances, suggestions }`, `{ settlement }`, and `{ activity }` payloads consistently, and expose API validation details so pages can associate them with their form fields.

Replace the starter UI in `client/src/App.jsx` and mount `BrowserRouter` from `client/src/main.jsx`. Add `client/src/pages/Home.jsx` for group creation (2–20 editable member rows), opening a group by ID or same-origin `/g/:id` link, and recently opened groups saved in localStorage. Add `client/src/pages/Group.jsx` to load group details and render Expenses, Balances, and Activity tabs. Keep reusable UI in `client/src/components/`: group form/member rows, expense form and list, balances/suggestions, activity list, and shared loading/error/field-error presentation. Implement expense editing by reusing the form in edit mode; support equal shares (default all members or selected members) and exact paise shares entered as rupee values. Convert every submitted monetary value to integer paise and format displayed paise as INR. Record each suggested payment through the settlement endpoint and refresh the balance/activity data afterward. Include a header invite-link button that copies the current `/g/:id` URL and visibly confirms success or failure.

Give each data load and mutation a visible pending state and error state; map API field details next to the corresponding group, expense, or payment inputs, and retain a form-level message for errors that cannot be mapped. Add plain responsive styles in `client/src/App.css` and `client/src/index.css`, replacing starter styling with accessible forms, tab controls, balance colors, and mobile layouts.

## Risks

The backend has no authentication; opening a group ID/link grants access to its ledger. The API expects integer paise and supplies balances with embedded member objects while settlement suggestions refer to member IDs, so the UI must resolve names from the loaded group rather than assume identical response shapes.

## Verification

Run `npm --prefix client run test` for Vitest money-conversion tests, including exact decimal conversion, paise display, invalid values, and precision beyond two decimal places. Run `npm run build` to verify the Vite production build and `npm test` to ensure the existing backend API suite remains passing. Manually verify group create/open and recent links, expense add/edit/delete with both split modes, balances and recorded payment, activity ordering, invite-link copy, field-level errors, and loading/error states at desktop and mobile widths.
