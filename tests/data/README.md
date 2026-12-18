# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesFilterSearchScenarios.ts` (added after PR #96) covers combined category filter + search: seed searches, searches after posting, subtotal isolation and rejected saves. Search matches description, category and date (not amount), per `ExpensesTab` in `src/App.jsx`. Data only; not executed.

`expensesFilterSearchCrossPeriodScenarios.ts` (added after PR #166) covers happy-path filter + search in Jan/Feb views for postings dated outside March, and several postings accumulating in one category (subtotals, float sums, non-ASCII search). Data only; not executed.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
