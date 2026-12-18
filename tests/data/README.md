# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesSearchSemanticsScenarios.ts` (after PR #171): regex-literal search, date-text search, case/whitespace handling, search persisting across period changes, searching newly posted lines. Expected values derive from `src/App.jsx` and the seeded ledger (all seeded lines dated day 01); not executed.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
