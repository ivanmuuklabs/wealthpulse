import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Additional Expenses datasets generated after PR #83. Data only: no spec
 * consumes this file yet. Complements expensesScenarios.ts.
 *
 * Seeded figures assume tests/helpers/expensesSetup.ts (Math.random stubbed to 0):
 * 15 lines / $1,382.00 per month. Seeded descriptions used here (Rent, Netflix)
 * are the ones already asserted in tests/expenses.search.filter.spec.ts.
 * Not executed.
 */

export interface FilterSearchScenario {
  id: string;
  purpose: string;
  category: ExpenseCategory | 'All';
  search: string;
  /** Rows expected under the seeded ledger (AND semantics, search matches description, category and date). */
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

/**
 * Category filter + search combinations on the seeded ledger. Search matching
 * category text and AND-combination with the category filter are asserted in
 * tests/expenses.search.filter.spec.ts ('search also matches the category name',
 * 'search and category filter combine (AND)').
 */
export const FILTER_SEARCH_SCENARIOS: FilterSearchScenario[] = [
  { id: 'fs-food-housing-text', purpose: 'search text of another category under a Food filter -> empty (PR #83 test 5)', category: 'Food', search: 'Housing', expectedRows: 0, expectedTotal: 0 },
  { id: 'fs-housing-rent', purpose: 'filter and search agree on the single rent line', category: 'Housing', search: 'Rent', expectedRows: 1, expectedTotal: BASELINE.seededByCategory.Housing },
  { id: 'fs-subs-netflix', purpose: 'search narrows a category to its matching lines', category: 'Subscriptions', search: 'netflix', expectedRows: 2, expectedTotal: 16, note: 'Seeded Subscriptions total is 16 across 2 lines; both Netflix per existing search spec.' },
  { id: 'fs-housing-netflix', purpose: 'vendor from another category under Housing -> empty', category: 'Housing', search: 'Netflix', expectedRows: 0, expectedTotal: 0 },
  { id: 'fs-all-category-text', purpose: 'All categories + category-name search equals the category subtotal', category: 'All', search: 'health', expectedRows: 2, expectedTotal: 30 },
  { id: 'fs-no-hit-zero-total', purpose: 'no-hit search yields empty state and $0.00 total', category: 'All', search: 'zzz-no-such-vendor', expectedRows: 0, expectedTotal: 0 },
];

export interface RepeatedRejectScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  attempts: number;
  /** Ledger must stay at baseline after every attempt. */
  expectedCount: number;
  expectedTotal: number;
}

/** Inputs the app currently rejects (empty description / empty amount), retried. */
export const REPEATED_REJECT_SCENARIOS: RepeatedRejectScenario[] = [
  { id: 'rej-empty-desc-x2', purpose: 'same rejected save twice (PR #83 test 4)', input: { description: '', amount: '25' }, attempts: 2, expectedCount: BASELINE.count, expectedTotal: BASELINE.total },
  { id: 'rej-empty-desc-x5', purpose: 'repeated rejection does not accumulate state', input: { description: '', amount: '25' }, attempts: 5, expectedCount: BASELINE.count, expectedTotal: BASELINE.total },
  { id: 'rej-empty-amount-x3', purpose: 'empty amount retried', input: { description: 'No amount', amount: '' }, attempts: 3, expectedCount: BASELINE.count, expectedTotal: BASELINE.total },
];

/**
 * Whitespace variants of the known no-trim gap (inv-whitespace-desc). Current
 * behaviour is unverified for tab input; desired policy (reject) is assumed.
 */
export const WHITESPACE_DESCRIPTION_SCENARIOS: ExpenseScenario2[] = [
  { id: 'ws-single-space', input: { description: ' ', amount: '20' }, note: 'Assumed policy: reject. Currently expected to post (no trim).' },
  { id: 'ws-many-spaces', input: { description: ' '.repeat(50), amount: '20' }, note: 'Assumed policy: reject.' },
  { id: 'ws-tab', input: { description: '\t', amount: '20' }, note: 'Unverified: browsers may strip/convert tab in text inputs.' },
];

interface ExpenseScenario2 {
  id: string;
  input: ExpenseInput;
  note: string;
}

/** Boundary amounts around zero, to pair with the negative/zero reject policy (assumed, unconfirmed). */
export const NON_POSITIVE_AMOUNT_BOUNDARIES: ExpenseScenario2[] = [
  { id: 'np-neg-cent', input: { description: 'Neg cent', amount: '-0.01' }, note: 'Same control as inv-negative.' },
  { id: 'np-zero-decimal', input: { description: 'Zero decimal', amount: '0.00' }, note: 'Same control as inv-zero.' },
  { id: 'np-neg-large', input: { description: 'Neg large', amount: '-9999999.99' }, note: 'Same control as inv-negative.' },
];
