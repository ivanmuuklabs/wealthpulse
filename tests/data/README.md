# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesTabLifecycleScenarios.ts` (generated after PR #104, data only): tab-leave state reset, add-form state after save, stale mount-time default date, adds dated in another month, add under an active sort, literal (non-regex) search, and out-of-range rows vs Charts/Budgets totals. Entries marked "Characterization" record current behaviour whose desired policy is unconfirmed.

`expensesDerivedMetricsScenarios.ts` (generated after PR #156, data only): how added expenses drive Charts Net Savings / "vs last month" % / Budget Alerts (strict >50%, top 4) and Budgets Total Spent / Remaining, including negative and exact-zero boundaries.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
