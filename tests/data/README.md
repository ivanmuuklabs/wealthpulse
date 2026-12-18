# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesNegativeFilterScenarios.ts` (generated after PR #98) holds negative search / category-filter / invalid-add data. Data only; not executed.

`expensesCrossFeatureScenarios.ts` (generated after PR #173) holds positive search semantics (partial date, category text, substring), postings made while a filter is active, month-scoped reconciliation postings, and float-drift multi-posting totals. Data only; not executed.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
