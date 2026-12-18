import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

/**
 * Datasets for Expenses views not covered by FILTER_SEARCH_COMBO_SCENARIOS (PR #115):
 * posted lines combined with a different period, several postings, amount sort,
 * a description equal to a category name, and out-of-range dates.
 *
 * Baseline (tests/helpers/expensesSetup.ts SEED, Math.random stubbed to 0): every
 * month Jan-Mar holds 15 lines / $1,382.00; per-category seed in SEED.byCategory.
 * Expected values are derived from the seed and the posted amounts, NOT executed.
 * Data only: no spec consumes this file yet.
 *
 * Flow per scenario: post every `inputs` line (the form default period is Mar),
 * then `viewMonth` (if set), then `filterCategory` ('All' = no filter), then
 * `searchTerm` (if set), then optionally sort by `sortBy`.
 */
export interface PeriodFilterScenario {
  id: string;
  purpose: string;
  inputs: (ExpenseInput & { category: ExpenseCategory })[];
  viewMonth?: 'Jan' | 'Feb' | 'Mar';
  filterCategory: ExpenseCategory | 'All';
  searchTerm?: string;
  sortBy?: { column: 'Date' | 'Category' | 'Amount'; clicks: 1 | 2 };
  expectedRows: number;
  expectedTotal: number;
  /** Expected first amount cell (absolute value) after sorting. */
  expectedFirstAmount?: number;
  note?: string;
}

export const PERIOD_FILTER_SCENARIOS: PeriodFilterScenario[] = [
  {
    id: 'pf-feb-food-own-filter',
    purpose: 'line dated in Feb is counted under Feb + its own category filter',
    inputs: [{ description: 'Feb groceries', amount: '25.00', category: 'Food', date: '2026-02-10' }],
    viewMonth: 'Feb', filterCategory: 'Food',
    expectedRows: 3, expectedTotal: 41,
  },
  {
    id: 'pf-feb-line-absent-in-mar',
    purpose: 'a Feb line must not leak into March under the same filter',
    inputs: [{ description: 'Feb groceries', amount: '25.00', category: 'Food', date: '2026-02-10' }],
    viewMonth: 'Mar', filterCategory: 'Food',
    expectedRows: 2, expectedTotal: 16,
  },
  {
    id: 'pf-two-postings-same-filter',
    purpose: 'two postings in one category add exactly to the filtered total',
    inputs: [
      { description: 'Coffee beans', amount: '12.50', category: 'Food' },
      { description: 'Bakery run', amount: '7.25', category: 'Food' },
    ],
    filterCategory: 'Food',
    expectedRows: 4, expectedTotal: 35.75,
  },
  {
    id: 'pf-filter-then-all',
    purpose: 'returning to All shows seed + posted line in the full ledger',
    inputs: [{ description: 'Team lunch', amount: '40.00', category: 'Food' }],
    filterCategory: 'All',
    expectedRows: 16, expectedTotal: 1422,
  },
  {
    id: 'pf-sort-amount-in-filter',
    purpose: 'Amount sort (largest first) inside a category filter puts the posted line on top',
    inputs: [{ description: 'Airport shuttle', amount: '35.50', category: 'Transport' }],
    filterCategory: 'Transport',
    sortBy: { column: 'Amount', clicks: 1 },
    expectedRows: 3, expectedTotal: 45.5, expectedFirstAmount: 35.5,
  },
  {
    id: 'pf-search-term-equals-category-excludes-other-filter',
    purpose: 'Food line described "Health" is hidden when the Health filter is active even though search matches its description',
    inputs: [{ description: 'Health', amount: '11.00', category: 'Food' }],
    filterCategory: 'Health', searchTerm: 'health',
    expectedRows: 2, expectedTotal: 30,
    note: 'Relies on search matching category name (seen in expenses.search.filter.spec.ts); the 2 rows are the seeded Health lines.',
  },
  {
    id: 'pf-out-of-range-date-under-filter',
    purpose: 'an April line is accepted but not shown in any seeded period, so Mar Food is unchanged',
    inputs: [{ description: 'Apr lunch', amount: '15.00', category: 'Food', date: '2026-04-01' }],
    viewMonth: 'Mar', filterCategory: 'Food',
    expectedRows: 2, expectedTotal: 16,
    note: 'Follows per-after-range characterization in expensesScenarios.ts; policy for out-of-range dates is not confirmed.',
  },
];
