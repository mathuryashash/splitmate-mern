# SplitMate client mobile and ID validation fixes

## Context

Two reported client defects make the expense split controls awkward on narrow screens and expose a raw API validation message when opening a malformed group ID. Fix them without changing backend behavior or the existing not-found message.

## Approach

In `client/src/api.js`, normalize group-ID validation errors inside the shared `getApiError` response mapping to “That doesn't look like a SplitMate group link or ID.” Both the Home open-group flow and Group page already use this helper; leave well-formed missing IDs as “Group not found.” In `client/src/App.css`, explicitly lay out `.split-choice` fieldset contents as a compact, left-aligned row that can wrap tightly on small screens, and check/adjust the member chip wrapping at 390px. Add focused regression tests for shared API error mapping and responsive layout rules using the existing client test runner, then run the requested client tests, build, and backend suite.

## Verification

Run `npm --prefix client run test`, `npm run build`, and `npm test`. Confirm tests cover malformed-ID mapping and preserve “Group not found”; inspect the 390px layout for left-aligned split controls and wrapping split chips.
