# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesStateEdgeScenarios.ts` (generated after PR #90) adds data not in the other files: numeric-vs-text amount sort traps, full category sort order, sort reset when switching column, search edge cases (untrimmed query, regex characters, category/partial-date text), filter persistence across months, filtered float totals, per-month filtered totals and same-day twin rows. No spec consumes it yet; not executed.

`expensesFormAndViewStateScenarios.ts` (generated after PR #114) adds: stale form default date after clicking a month inside the tab, date/category retained after Save, rows added while filters hide them, sort persistence across months, filters/sort reset when leaving the tab, whitespace/padded/unicode/HTML search text, footer singular/plural wording, negative-amount rendering, empty-date rows and sort-tie order. No spec consumes it yet; not executed.

`expensesCrossViewAndLifecycleScenarios.ts` (generated after PR #127) adds: unsaved form input surviving a form toggle, rejected Save keeping the form open, Dashboard KPIs/Recent Transactions reflecting added rows (and other months unaffected), month shared across tabs/header, and Sign Out discarding added rows. No spec consumes it yet; not executed.

`expensesBudgetsAndSessionScenarios.ts` (generated after PR #179) adds: form discarded when leaving the Expenses tab (and default date re-synced on return), Budgets totals/category card reflecting an added row, month shared Budgets -> Expenses, out-of-range rows ignored by Dashboard/Budgets, Recent Transactions 8-row cap with Net Savings, same-day tie order, negative amount seen from Dashboard/Budgets (characterization) and Sign Out resetting budgets and landing tab. No spec consumes it yet; not executed.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
