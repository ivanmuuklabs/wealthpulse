# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesStateEdgeScenarios.ts` (generated after PR #90) adds data not in the other files: numeric-vs-text amount sort traps, full category sort order, sort reset when switching column, search edge cases (untrimmed query, regex characters, category/partial-date text), filter persistence across months, filtered float totals, per-month filtered totals and same-day twin rows. No spec consumes it yet; not executed.

`expensesSortFilterInteractionScenarios.ts` (generated after PR #117) adds sort combined with category filter + search, sort surviving a category-filter change and a month change, and numeric sort of sub-dollar decimals. No spec consumes it yet; not executed; sort persistence across filter/month change is unverified.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
