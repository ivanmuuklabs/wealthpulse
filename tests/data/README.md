# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesStateEdgeScenarios.ts` (generated after PR #90) adds data not in the other files: numeric-vs-text amount sort traps, full category sort order, sort reset when switching column, search edge cases (untrimmed query, regex characters, category/partial-date text), filter persistence across months, filtered float totals, per-month filtered totals and same-day twin rows. No spec consumes it yet; not executed.

`expensesSessionStateScenarios.ts` (generated after PR #162) adds: form default date fixed at tab mount (stale after switching month inside the tab), date/category retained after Save, filter/sort reset on tab switch, whitespace-only search, date-fragment search, sort re-applied after adding a row, amount parsing (`1e2`, `.5`, `007.50`) and in-memory data lost on logout. No spec consumes it yet; not executed.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
