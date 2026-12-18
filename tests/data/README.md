# Expenses critical-scenario datasets

`expensesScenarios.ts` holds data for the Expenses tab, generated after PR #76. It does not add or change tests.

Groups: amounts (precision/magnitude), invalid input (incl. the known gaps), description text (escaping/length), period cut-off, per-category budget thresholds (exact / over), bulk and duplicate postings.

Status: written from `src/App.jsx` and the PR #76 page objects; not executed. Entries with a `note` flag unverified or assumed policy (e.g. rejecting negative/zero amounts, sub-cent rounding, cross-year filtering).

`expensesFilterSearchScenarios.ts` (added after PR #161) holds filter/search/no-residue data: cross-category absence, own-category presence, no-match searches, rejected saves under filters, filter + search combinations. Derived from the PR #110 negative spec, `expensesSetup` (`SEED`) and `ExpensesPage`; app source not read; not executed. No spec consumes it yet.
