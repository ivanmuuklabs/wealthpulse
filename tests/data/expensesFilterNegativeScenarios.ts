import { BASELINE, ExpenseCategory } from './expensesScenarios';

/**
 * Datasets generated after PR #106 (negative filter + search tests). Data only:
 * no spec consumes this file yet. Complements expensesFilterScenarios.ts, whose
 * fs-housing-netflix / fs-food-housing-text / fs-no-hit-zero-total cases are
 * already covered by tests/expenses.filter.search.negative.spec.ts, so they are
 * not repeated here.
 *
 * Seeded figures assume tests/helpers/expensesSetup.ts (Math.random stubbed to 0):
 * 15 lines / $1,382.00 per month. Only descriptions already asserted in existing
 * specs (Rent -> Housing, Netflix -> Subscriptions) are used as vendor text.
 * Not executed or type-checked against a run.
 */

export interface NegativeFilterScenario {
  id: string;
  purpose: string;
  category: ExpenseCategory | 'All';
  search: string;
  expectedRows: number;
  expectedTotal: number;
  /** Set when the expectation depends on behaviour not confirmed by an existing spec. */
  note?: string;
}

/** Category + search pairs that must match nothing (AND semantics). */
export const EMPTY_COMBINATION_SCENARIOS: NegativeFilterScenario[] = [
  { id: 'neg-subs-rent', purpose: 'Housing vendor under Subscriptions', category: 'Subscriptions', search: 'Rent', expectedRows: 0, expectedTotal: 0 },
  { id: 'neg-utilities-netflix', purpose: 'Subscriptions vendor under Utilities', category: 'Utilities', search: 'Netflix', expectedRows: 0, expectedTotal: 0 },
  { id: 'neg-health-subscriptions-text', purpose: 'another category name under Health', category: 'Health', search: 'Subscriptions', expectedRows: 0, expectedTotal: 0 },
  { id: 'neg-shopping-housing-text', purpose: 'another category name under Shopping', category: 'Shopping', search: 'Housing', expectedRows: 0, expectedTotal: 0 },
  { id: 'neg-transport-rent', purpose: 'Housing vendor under Transport', category: 'Transport', search: 'Rent', expectedRows: 0, expectedTotal: 0 },
  { id: 'neg-entertainment-netflix', purpose: 'Netflix is Subscriptions, not Entertainment', category: 'Entertainment', search: 'Netflix', expectedRows: 0, expectedTotal: 0 },
];

/** Search text with special characters that no seeded line contains. */
export const SPECIAL_CHARACTER_SEARCH_SCENARIOS: NegativeFilterScenario[] = [
  { id: 'spec-regex-wildcard', purpose: 'regex wildcard must be treated as literal text', category: 'All', search: '.*', expectedRows: 0, expectedTotal: 0, note: 'Unverified: assumes plain substring matching (not regex); confirm in src/App.jsx.' },
  { id: 'spec-open-bracket', purpose: 'unbalanced bracket must not break the ledger', category: 'All', search: '[', expectedRows: 0, expectedTotal: 0, note: 'Unverified: same assumption as spec-regex-wildcard.' },
  { id: 'spec-html-tag', purpose: 'markup in search is not interpreted', category: 'All', search: '<b>Rent</b>', expectedRows: 0, expectedTotal: 0 },
  { id: 'spec-sql-like', purpose: "quote characters in search", category: 'All', search: "' OR 1=1 --", expectedRows: 0, expectedTotal: 0 },
];

/** Recovery: an empty combined result, then one control is corrected. */
export interface RecoveryScenario {
  id: string;
  purpose: string;
  start: { category: ExpenseCategory; search: string };
  /** Step that fixes the result. */
  fix: { category?: ExpenseCategory | 'All'; search?: string };
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

export const RECOVERY_SCENARIOS: RecoveryScenario[] = [
  { id: 'rec-clear-search-subs', purpose: 'clearing the search restores the category subtotal', start: { category: 'Subscriptions', search: 'zzz-no-such-vendor' }, fix: { search: '' }, expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Subscriptions },
  { id: 'rec-clear-search-housing', purpose: 'clearing the search restores the single rent line', start: { category: 'Housing', search: 'zzz-no-such-vendor' }, fix: { search: '' }, expectedRows: 1, expectedTotal: BASELINE.seededByCategory.Housing },
  { id: 'rec-all-categories', purpose: 'switching to All with the same search shows the matching vendor again', start: { category: 'Housing', search: 'Netflix' }, fix: { category: 'All' }, expectedRows: 2, expectedTotal: 16, note: 'Netflix = 2 rows / $16 per tests/expenses.search.filter.spec.ts.' },
  { id: 'rec-fix-search-keep-filter', purpose: 'correcting the search under the same filter', start: { category: 'Housing', search: 'Netflix' }, fix: { search: 'Rent' }, expectedRows: 1, expectedTotal: BASELINE.seededByCategory.Housing },
];

/** Case variants of a vendor that does match: must not be treated as no-hit. */
export const CASE_VARIANT_SCENARIOS: NegativeFilterScenario[] = [
  { id: 'case-upper', purpose: 'upper-case vendor under its category', category: 'Subscriptions', search: 'NETFLIX', expectedRows: 2, expectedTotal: 16, note: 'Case-insensitivity inferred from the existing lower-case "netflix" search; upper-case itself unverified.' },
  { id: 'case-mixed', purpose: 'mixed-case vendor under All', category: 'All', search: 'nEtFlIx', expectedRows: 2, expectedTotal: 16, note: 'Same inference as case-upper.' },
];
