import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Datasets for combined category-filter + search behaviour on the Expenses tab,
 * generated after PR #96 (negative filter/search tests).
 *
 * Derived from ExpensesTab in src/App.jsx (not executed):
 *  - month filter is applied first, then category filter, then search;
 *  - search is a case-insensitive substring match on description OR category
 *    OR date string (YYYY-MM-DD). Amounts are NOT searched;
 *  - total/count in the footer reflect the filtered list.
 *
 * Seed (tests/helpers/expensesSetup.ts, Math.random stubbed to 0), March view:
 * 15 rows, all dated 2026-03-01, descriptions:
 *   Housing "Rent payment" x1 (1200) | Food "Whole Foods" x2 (16)
 *   Transport "Gas station" x2 (10)  | Entertainment "Movie tickets" x2 (20)
 *   Health "Pharmacy" x2 (30)        | Utilities "Electric bill" x2 (60)
 *   Shopping "Amazon order" x2 (30)  | Subscriptions "Netflix" x2 (16)
 *
 * Data only: no spec consumes this file yet.
 */

export interface SearchScenario {
  id: string;
  purpose: string;
  /** Optional expense posted first (default date = 2026-03-15 in March view). */
  post?: ExpenseInput;
  categoryFilter: 'All' | ExpenseCategory;
  search: string;
  /** Expected rows / footer total after filter + search (March view). */
  expectedCount: number;
  expectedTotal: number;
  note?: string;
}

/** Search over the untouched seed (no posting). */
export const SEED_SEARCH_SCENARIOS: SearchScenario[] = [
  { id: 'srch-desc-two-rows', purpose: 'description match returns both seeded rows', categoryFilter: 'All', search: 'whole foods', expectedCount: 2, expectedTotal: 16 },
  { id: 'srch-case-insensitive', purpose: 'upper-case query matches (description and category)', categoryFilter: 'All', search: 'FOOD', expectedCount: 2, expectedTotal: 16 },
  { id: 'srch-category-name', purpose: 'category name matches rows whose description lacks it', categoryFilter: 'All', search: 'health', expectedCount: 2, expectedTotal: 30 },
  { id: 'srch-date-full', purpose: 'full date string matches every seeded row', categoryFilter: 'All', search: '2026-03-01', expectedCount: 15, expectedTotal: 1382 },
  { id: 'srch-date-partial', purpose: 'partial date matches', categoryFilter: 'All', search: '03-01', expectedCount: 15, expectedTotal: 1382 },
  { id: 'srch-other-month-date', purpose: 'February date string finds nothing in the March view', categoryFilter: 'All', search: '2026-02', expectedCount: 0, expectedTotal: 0 },
  { id: 'srch-no-match', purpose: 'unknown text shows the empty state', categoryFilter: 'All', search: 'zzz-no-match', expectedCount: 0, expectedTotal: 0 },
  { id: 'srch-amount-not-searched', purpose: 'amounts are not searchable (seed has no "40" in text or date)', categoryFilter: 'All', search: '40', expectedCount: 0, expectedTotal: 0, note: 'Backs the unverified assumption in PR #96 test 5.' },
  { id: 'srch-single-space', purpose: 'whitespace is not trimmed: matches only descriptions containing a space', categoryFilter: 'All', search: ' ', expectedCount: 11, expectedTotal: 1336, note: 'Characterization (Health/Subscriptions descriptions have no space); desired policy unconfirmed.' },
  { id: 'srch-filter-conflict', purpose: 'category filter and a search for another category intersect to empty', categoryFilter: 'Food', search: 'health', expectedCount: 0, expectedTotal: 0 },
  { id: 'srch-filter-agree', purpose: 'filter and matching search intersect to the single Housing row', categoryFilter: 'Housing', search: 'rent', expectedCount: 1, expectedTotal: 1200 },
];

/** Search after posting expenses (March view, default posting date 2026-03-15). */
export const POSTED_SEARCH_SCENARIOS: SearchScenario[] = [
  { id: 'post-case-insensitive', purpose: 'posted description found regardless of case', post: { description: 'Team lunch', amount: '40.00', category: 'Food' }, categoryFilter: 'All', search: 'TEAM LUNCH', expectedCount: 1, expectedTotal: 40 },
  { id: 'post-wrong-filter', purpose: 'posted Food row hidden under Housing filter', post: { description: 'Team lunch', amount: '40.00', category: 'Food' }, categoryFilter: 'Housing', search: 'team lunch', expectedCount: 0, expectedTotal: 0 },
  { id: 'post-date-search-new', purpose: 'posted default date 2026-03-15 is searchable and isolates the new row', post: { description: 'Team lunch', amount: '40.00', category: 'Food' }, categoryFilter: 'All', search: '03-15', expectedCount: 1, expectedTotal: 40 },
  { id: 'post-date-search-seed', purpose: 'seed date search does not include the new 03-15 row', post: { description: 'Team lunch', amount: '40.00', category: 'Food' }, categoryFilter: 'All', search: '03-01', expectedCount: 15, expectedTotal: 1382 },
  { id: 'post-collision-all', purpose: 'description equal to another category name: search "health" returns 2 Health rows + the Food row', post: { description: 'Health', amount: '11', category: 'Food' }, categoryFilter: 'All', search: 'health', expectedCount: 3, expectedTotal: 41 },
  { id: 'post-collision-food', purpose: 'same posting under Food filter returns only the Food row', post: { description: 'Health', amount: '11', category: 'Food' }, categoryFilter: 'Food', search: 'health', expectedCount: 1, expectedTotal: 11 },
  { id: 'post-collision-health', purpose: 'same posting under Health filter excludes the Food row', post: { description: 'Health', amount: '11', category: 'Food' }, categoryFilter: 'Health', search: 'health', expectedCount: 2, expectedTotal: 30 },
  { id: 'post-other-month', purpose: 'a February-dated posting is not visible in the March view even when searched', post: { description: 'Feb only', amount: '25', category: 'Food', date: '2026-02-10' }, categoryFilter: 'All', search: 'feb only', expectedCount: 0, expectedTotal: 0 },
];

/** Category subtotal isolation: posting in one category must not move others. */
export const SUBTOTAL_ISOLATION_SCENARIOS = [
  {
    id: 'iso-food-into-housing',
    post: { description: 'Team lunch', amount: '40.00', category: 'Food' } as ExpenseInput,
    checks: [
      { filter: 'Housing', expectedCount: 1, expectedTotal: 1200 },
      { filter: 'Food', expectedCount: 3, expectedTotal: 56 },
      { filter: 'Transport', expectedCount: 2, expectedTotal: 10 },
    ],
  },
  {
    id: 'iso-housing-into-subscriptions',
    post: { description: 'Annual fee', amount: '99.99', category: 'Housing' } as ExpenseInput,
    checks: [
      { filter: 'Housing', expectedCount: 2, expectedTotal: 1299.99 },
      { filter: 'Subscriptions', expectedCount: 2, expectedTotal: 16 },
    ],
  },
] as const;

/** Rejected saves (handleAdd returns when description or amount is empty): nothing may change. */
export const REJECTED_SAVE_SCENARIOS = [
  { id: 'rej-empty-amount-food-filter', input: { description: 'Team lunch', amount: '', category: 'Food' } as ExpenseInput, categoryFilter: 'Food', expectedCount: 2, expectedTotal: 16 },
  { id: 'rej-empty-desc-all', input: { description: '', amount: '40.00', category: 'Food' } as ExpenseInput, categoryFilter: 'All', expectedCount: 15, expectedTotal: 1382 },
  { id: 'rej-both-empty', input: { description: '', amount: '', category: 'Food' } as ExpenseInput, categoryFilter: 'All', expectedCount: 15, expectedTotal: 1382 },
] as const;
