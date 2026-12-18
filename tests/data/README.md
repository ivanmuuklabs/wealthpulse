# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

`expensesInteractionScenarios.ts` (generated after PR #101) adds data-only scenarios: numeric amount sort, category sort without ties, sort-then-add, filter persistence across months, adding a row hidden by the active filter, category-text and partial-date search, and the stale add-form default date after a month switch (characterization, policy unconfirmed).

`expensesNavigationScenarios.ts` (generated after PR #169) adds data-only scenarios: local filter/sort/form state reset on tab navigation, form default date after re-opening the tab, sort direction on column switch and across months, amount ties, Dashboard propagation of an added expense, untrimmed/literal search edge cases, and loss of added data after Sign Out.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).
