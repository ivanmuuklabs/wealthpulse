# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesFilterSearchScenarios.ts` (added after PR #96) covers combined category filter + search: seed searches, searches after posting, subtotal isolation and rejected saves. Search matches description, category and date (not amount), per `ExpensesTab` in `src/App.jsx`. Data only; not executed.

`expensesSortStateScenarios.ts` (added after PR #116) covers column sorting (amount/category/date, toggle behaviour, sort + filter/search), filter/search state across month switches, the add-form default date, number parsing (`.5`, `1e2`) and literal (non-regex) search. The month filter hard-codes year 2026 (`getMonthTransactions`), which resolves the year note on `per-prior-year-same-month`. Month-switch and stale-form-date entries are unverified (MonthButton not read). Data only; not executed.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
