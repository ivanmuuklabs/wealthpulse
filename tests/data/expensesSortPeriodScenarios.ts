import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Datasets for sorting combined with category filter, and for month isolation
 * of postings, generated after PR #172 (negative search-scenario tests).
 *
 * Basis (not executed; static review only):
 *  - Seed (tests/helpers/expensesSetup.ts): every month has 15 rows totalling 1382,
 *    per-row amounts: Housing 1200 x1, Food 8 x2, Transport 5 x2, Entertainment 10 x2,
 *    Health 15 x2, Utilities 30 x2, Shopping 15 x2, Subscriptions 8 x2
 *    (derived from the per-category seeded totals in expensesScenarios.BASELINE).
 *  - Sort behaviour confirmed by tests/expenses.sorting.spec.ts: Amount header is
 *    largest-first on first click, smallest-first on second; Category header is
 *    Z->A first, then A->Z; Date default is newest first, click flips to oldest first.
 *  - Ties (equal amounts / equal dates) have no asserted order: scenarios below
 *    only list amounts, never which tied row comes first.
 *
 * Data only: no spec consumes this file yet.
 */

/** Amount sort under a category filter, after posting extra rows (March view). */
export interface SortFilterScenario {
  id: string;
  purpose: string;
  posts: ExpenseInput[];
  categoryFilter: 'All' | ExpenseCategory;
  /** Amount header clicks: 1 = largest first, 2 = smallest first. */
  amountClicks: 1 | 2;
  /** Absolute amounts of visible rows in display order. */
  expectedAmounts: number[];
  expectedTotal: number;
}

export const SORT_FILTER_SCENARIOS: SortFilterScenario[] = [
  {
    id: 'sortf-food-desc-new-on-top',
    purpose: 'posted Food 40.00 leads the largest-first order inside the Food filter',
    posts: [{ description: 'Team lunch', amount: '40.00', category: 'Food' }],
    categoryFilter: 'Food',
    amountClicks: 1,
    expectedAmounts: [40, 8, 8],
    expectedTotal: 56,
  },
  {
    id: 'sortf-food-asc-new-last',
    purpose: 'same data, smallest first: posted row is last',
    posts: [{ description: 'Team lunch', amount: '40.00', category: 'Food' }],
    categoryFilter: 'Food',
    amountClicks: 2,
    expectedAmounts: [8, 8, 40],
    expectedTotal: 56,
  },
  {
    id: 'sortf-transport-small-post',
    purpose: 'sub-seed amount sorts below the seeded 5.00 rows when smallest first',
    posts: [{ description: 'Bus token', amount: '0.50', category: 'Transport' }],
    categoryFilter: 'Transport',
    amountClicks: 2,
    expectedAmounts: [0.5, 5, 5],
    expectedTotal: 10.5,
  },
  {
    id: 'sortf-housing-two-rows',
    purpose: 'posted Housing 99.99 sorts after rent (largest first); filter hides other categories',
    posts: [{ description: 'Annual fee', amount: '99.99', category: 'Housing' }],
    categoryFilter: 'Housing',
    amountClicks: 1,
    expectedAmounts: [1200, 99.99],
    expectedTotal: 1299.99,
  },
  {
    id: 'sortf-all-large-first',
    purpose: 'a posting larger than rent takes the top slot across All categories',
    posts: [{ description: 'Equipment', amount: '5000', category: 'Shopping' }],
    categoryFilter: 'All',
    amountClicks: 1,
    expectedAmounts: [5000, 1200],
    expectedTotal: 6382,
    note: 'Only the first two amounts are asserted (expectedAmounts is a prefix); total is the full ledger.',
  } as SortFilterScenario & { note: string },
];

/** Category header order over the seed (first click Z->A, second A->Z), All filter. */
export const CATEGORY_SORT_ORDER = {
  firstClickFirstRow: 'Utilities',
  secondClickFirstRow: 'Entertainment',
  alphabetical: [
    'Entertainment', 'Food', 'Health', 'Housing',
    'Shopping', 'Subscriptions', 'Transport', 'Utilities',
  ],
} as const;

/**
 * Month isolation: a posting dated in one seeded month must appear only in that
 * month's view; other months keep 15 rows / 1382.
 */
export interface MonthIsolationScenario {
  id: string;
  purpose: string;
  post: ExpenseInput;
  /** Month the row lands in; counts/totals per month view after posting. */
  views: { month: 'Jan' | 'Feb' | 'Mar'; expectedCount: number; expectedTotal: number }[];
}

export const MONTH_ISOLATION_SCENARIOS: MonthIsolationScenario[] = [
  {
    id: 'mon-feb-only',
    purpose: 'a 2026-02-10 posting changes February only',
    post: { description: 'Feb only', amount: '25', category: 'Food', date: '2026-02-10' },
    views: [
      { month: 'Jan', expectedCount: 15, expectedTotal: 1382 },
      { month: 'Feb', expectedCount: 16, expectedTotal: 1407 },
      { month: 'Mar', expectedCount: 15, expectedTotal: 1382 },
    ],
  },
  {
    id: 'mon-jan-boundary',
    purpose: 'a 2026-01-31 posting (last day of January) changes January only',
    post: { description: 'Jan 31', amount: '10', category: 'Utilities', date: '2026-01-31' },
    views: [
      { month: 'Jan', expectedCount: 16, expectedTotal: 1392 },
      { month: 'Feb', expectedCount: 15, expectedTotal: 1382 },
      { month: 'Mar', expectedCount: 15, expectedTotal: 1382 },
    ],
  },
  {
    id: 'mon-mar-boundary',
    purpose: 'a 2026-03-31 posting (last day of March) changes March only',
    post: { description: 'Mar 31', amount: '10', category: 'Utilities', date: '2026-03-31' },
    views: [
      { month: 'Jan', expectedCount: 15, expectedTotal: 1382 },
      { month: 'Feb', expectedCount: 15, expectedTotal: 1382 },
      { month: 'Mar', expectedCount: 16, expectedTotal: 1392 },
    ],
  },
];

/** Accumulation under a filter: repeated postings in one category. */
export const FILTER_ACCUMULATION_SCENARIO = {
  id: 'acc-food-three-posts',
  posts: [
    { description: 'Lunch A', amount: '12.50', category: 'Food' },
    { description: 'Lunch B', amount: '7.25', category: 'Food' },
    { description: 'Lunch C', amount: '0.25', category: 'Food' },
  ] as ExpenseInput[],
  categoryFilter: 'Food' as const,
  expectedCount: 5,
  expectedTotal: 36, // 16 seeded + 12.50 + 7.25 + 0.25
  allViewCount: 18,
  allViewTotal: 1402, // 1382 + 20.00
};
