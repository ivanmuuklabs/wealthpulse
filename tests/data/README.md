# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesFormStateScenarios.ts` (generated after PR #168, data only) adds: add-form state handling (rejected save, retained category/date, close/reopen), cleared date input, literal search text, tab-state lifetime (tab switch vs sign-out) and dashboard KPI impact of an added line.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
