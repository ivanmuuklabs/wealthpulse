# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesBoundaryScenarios.ts` (after PR #151) adds month cut-off days (Jan 31, Feb 28, Mar 1), prior-year and pre-range dates, multi-month postings and period-scoped search. Data only; not executed.

`expensesSearchCrossViewScenarios.ts` (after PR #187) adds search semantics (date/amount/literal/space handling), Budgets/Charts effects per period (incl. out-of-range and January edge) and filter reset on tab switch. Data only; not executed.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
