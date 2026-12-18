# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesFormDisplaySearchScenarios.ts` (after PR #147): rendered amount text, add-form state (stale default date after a month switch, fields kept after save, row hidden by an active filter), search scope (amount/other-month dates not searched, partial category, non-ASCII case folding) and category sort. Data only, not executed.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
