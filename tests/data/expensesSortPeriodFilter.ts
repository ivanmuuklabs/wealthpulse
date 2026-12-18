import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Datasets for Expenses behaviours not yet modelled in tests/data, generated after PR #184:
 * sorting combined with a filter, month switching with a filter/search, and tie/boundary
 * amounts. Data only: no spec consumes this file yet.
 *
 * Seed (tests/helpers/expensesSetup.ts SEED, Math.random stubbed to 0), per month:
 * Housing 1 x 1,200 | Food 2 x 8 | Transport 2 x 5 | Entertainment 2 x 10 |
 * Health 2 x 15 | Utilities 2 x 30 | Shopping 2 x 15 | Subscriptions 2 x 8 (15 rows, $1,382.00).
 * Seeded lines are dated the 1st of their month (from tests/expenses.sorting.spec.ts).
 * Expected values are derived from the seed and posted amounts; NOT executed.
 * Default viewed month is assumed to be Mar (as in the other datasets).
 */
export type PostedLine = ExpenseInput & { category: ExpenseCategory };

export type SortColumn = 'Date' | 'Category' | 'Amount';

export interface SortFilterScenario {
  id: string;
  purpose: string;
  inputs: PostedLine[];
  filterCategory: ExpenseCategory;
  /** Header clicks applied in order after the filter. */
  sortClicks: SortColumn[];
  expectedRows: number;
  expectedTotal: number;
  /** Absolute amounts in display order after the clicks (first -> last). */
  expectedAmountsInOrder?: number[];
  note?: string;
}

/** Sorting must reorder only the filtered rows and keep the filtered total unchanged. */
export const SORT_WITH_FILTER_SCENARIOS: SortFilterScenario[] = [
  {
    id: 'sort-amount-desc-within-food',
    purpose: 'Amount sort (largest first) inside the Food filter ranks the new large line above the seeded ones',
    inputs: [{ description: 'Sort food big', amount: '90.00', category: 'Food' }],
    filterCategory: 'Food',
    sortClicks: ['Amount'],
    expectedRows: 3,
    expectedTotal: 106,
    expectedAmountsInOrder: [90, 8, 8],
  },
  {
    id: 'sort-amount-asc-within-food',
    purpose: 'second Amount click reverses to smallest first inside the filter',
    inputs: [{ description: 'Sort food small', amount: '0.50', category: 'Food' }],
    filterCategory: 'Food',
    sortClicks: ['Amount', 'Amount'],
    expectedRows: 3,
    expectedTotal: 16.5,
    expectedAmountsInOrder: [0.5, 8, 8],
  },
  {
    id: 'sort-tie-amounts-keep-all-rows',
    purpose: 'three equal amounts: all rows stay listed and the total counts each one',
    inputs: [
      { description: 'Tie A', amount: '5.00', category: 'Transport' },
      { description: 'Tie B', amount: '5.00', category: 'Transport' },
    ],
    filterCategory: 'Transport',
    sortClicks: ['Amount'],
    expectedRows: 4,
    expectedTotal: 20,
    expectedAmountsInOrder: [5, 5, 5, 5],
    note: 'Relative order of tied rows is not asserted (unspecified).',
  },
];

export interface MonthSwitchScenario {
  id: string;
  purpose: string;
  inputs: PostedLine[];
  /** Month the lines are dated in (ISO dates are on the inputs). */
  postedMonth: 'Jan' | 'Feb' | 'Mar';
  filterCategory: ExpenseCategory;
  /** Month to switch to after posting and filtering. */
  switchTo: 'Jan' | 'Feb' | 'Mar';
  searchTerm?: string;
  /** Expected ledger in the month switched to. */
  expectedRows: number;
  expectedTotal?: number;
  expectEmptyState?: boolean;
  note?: string;
}

/** A posted line must appear only in its own month, with and without a category filter. */
export const MONTH_SWITCH_SCENARIOS: MonthSwitchScenario[] = [
  {
    id: 'month-jan-line-visible-in-jan-filter',
    purpose: 'a Health line dated in January appears under the Health filter after switching to Jan',
    inputs: [{ description: 'Jan physio', amount: '40.00', category: 'Health', date: '2026-01-20' }],
    postedMonth: 'Jan',
    filterCategory: 'Health',
    switchTo: 'Jan',
    expectedRows: 3,
    expectedTotal: 70,
  },
  {
    id: 'month-jan-line-absent-in-feb',
    purpose: 'the same January Health line is absent when viewing Feb under the Health filter',
    inputs: [{ description: 'Jan physio', amount: '40.00', category: 'Health', date: '2026-01-20' }],
    postedMonth: 'Jan',
    filterCategory: 'Health',
    switchTo: 'Feb',
    expectedRows: 2,
    expectedTotal: 30,
  },
  {
    id: 'month-feb-search-not-in-mar',
    purpose: 'a Feb Shopping line found by search in Feb is not found by the same search in Mar',
    inputs: [{ description: 'Feb gadget', amount: '60.00', category: 'Shopping', date: '2026-02-12' }],
    postedMonth: 'Feb',
    filterCategory: 'Shopping',
    switchTo: 'Mar',
    searchTerm: 'feb gadget',
    expectedRows: 0,
    expectEmptyState: true,
    note: 'Empty-state total text intentionally not modelled (unverified).',
  },
  {
    id: 'month-boundary-last-day-feb',
    purpose: 'a line dated 2026-02-28 belongs to Feb, not Mar, under its own filter',
    inputs: [{ description: 'Feb end utilities', amount: '25.00', category: 'Utilities', date: '2026-02-28' }],
    postedMonth: 'Feb',
    filterCategory: 'Utilities',
    switchTo: 'Mar',
    expectedRows: 2,
    expectedTotal: 60,
  },
];

export interface AmountTotalScenario {
  id: string;
  purpose: string;
  inputs: PostedLine[];
  filterCategory: ExpenseCategory;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

/** Filtered footer total must be exact for cent-level and mixed-precision postings. */
export const FILTERED_TOTAL_ACCURACY_SCENARIOS: AmountTotalScenario[] = [
  {
    id: 'total-dimes-in-entertainment',
    purpose: 'three 0.10 postings add exactly 0.30 to the filtered total (float-sum trap)',
    inputs: [
      { description: 'Dime E1', amount: '0.10', category: 'Entertainment' },
      { description: 'Dime E2', amount: '0.10', category: 'Entertainment' },
      { description: 'Dime E3', amount: '0.10', category: 'Entertainment' },
    ],
    filterCategory: 'Entertainment',
    expectedRows: 5,
    expectedTotal: 20.3,
  },
  {
    id: 'total-thousands-in-subscriptions',
    purpose: 'thousands separator in the filtered total',
    inputs: [{ description: 'Annual plan', amount: '1234.56', category: 'Subscriptions' }],
    filterCategory: 'Subscriptions',
    expectedRows: 3,
    expectedTotal: 1250.56,
  },
  {
    id: 'total-single-cent-in-housing',
    purpose: 'a one-cent Housing line grows the single-row category to two rows',
    inputs: [{ description: 'Housing cent', amount: '0.01', category: 'Housing' }],
    filterCategory: 'Housing',
    expectedRows: 2,
    expectedTotal: 1200.01,
  },
];
