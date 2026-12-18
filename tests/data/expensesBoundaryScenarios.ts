import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

/**
 * Datasets for Expenses month-boundary and cross-period views NOT used by
 * PERIOD_FILTER_SCENARIOS (PR #123) or the negative specs of PR #151.
 * Those cover Feb->Mar leakage and an April line; these add the Jan/Feb/Mar
 * cut-off days, a prior-year same-month date, a pre-range date, postings in
 * several months, and search scoped to one period.
 *
 * Baseline (tests/helpers/expensesSetup.ts SEED, Math.random stubbed to 0):
 * every month Jan-Mar holds 15 lines / $1,382.00; per-category seed in SEED.byCategory.
 * Expected values are derived from the seed and the posted amounts; NOT executed.
 * Data only: no spec consumes this file yet.
 *
 * Flow per scenario: post every `inputs` line (form default period is Mar), then for
 * each entry of `views`: select `month`, select `filterCategory` ('All' = no filter),
 * type `searchTerm` (if set), and compare rows/total.
 */
export interface BoundaryView {
  month: 'Jan' | 'Feb' | 'Mar';
  filterCategory: ExpenseCategory | 'All';
  searchTerm?: string;
  expectedRows: number;
  expectedTotal: number;
}

export interface BoundaryScenario {
  id: string;
  purpose: string;
  inputs: (ExpenseInput & { category: ExpenseCategory; date: string })[];
  views: BoundaryView[];
  note?: string;
}

export const BOUNDARY_SCENARIOS: BoundaryScenario[] = [
  {
    id: 'bd-jan-last-day-stays-in-jan',
    purpose: 'Jan 31 line is counted in Jan and not in Feb (month cut-off)',
    inputs: [{ description: 'Jan close-out', amount: '10.00', category: 'Food', date: '2026-01-31' }],
    views: [
      { month: 'Jan', filterCategory: 'All', expectedRows: 16, expectedTotal: 1392 },
      { month: 'Feb', filterCategory: 'All', expectedRows: 15, expectedTotal: 1382 },
    ],
  },
  {
    id: 'bd-feb-last-day-stays-in-feb',
    purpose: 'Feb 28 line is counted in Feb Food and not in Mar Food',
    inputs: [{ description: 'Feb close-out', amount: '20.00', category: 'Food', date: '2026-02-28' }],
    views: [
      { month: 'Feb', filterCategory: 'Food', expectedRows: 3, expectedTotal: 36 },
      { month: 'Mar', filterCategory: 'Food', expectedRows: 2, expectedTotal: 16 },
    ],
  },
  {
    id: 'bd-mar-first-day-not-in-feb',
    purpose: 'Mar 1 line is counted in Mar Transport and not in Feb Transport',
    inputs: [{ description: 'Mar opener', amount: '7.50', category: 'Transport', date: '2026-03-01' }],
    views: [
      { month: 'Mar', filterCategory: 'Transport', expectedRows: 3, expectedTotal: 17.5 },
      { month: 'Feb', filterCategory: 'Transport', expectedRows: 2, expectedTotal: 10 },
    ],
  },
  {
    id: 'bd-prior-year-same-month-excluded',
    purpose: 'a 2025-03 line must not appear in Mar 2026 (month filter must not mix years)',
    inputs: [{ description: 'Mar 2025 lunch', amount: '9.00', category: 'Food', date: '2025-03-15' }],
    views: [{ month: 'Mar', filterCategory: 'Food', expectedRows: 2, expectedTotal: 16 }],
    note: 'Derived from the "2026-MM" prefix match in getMonthTransactions; product policy for out-of-range dates is unconfirmed.',
  },
  {
    id: 'bd-before-range-excluded-from-jan',
    purpose: 'a Dec 2025 line must not appear in Jan under its own category filter',
    inputs: [{ description: 'Dec 2025 gadget', amount: '18.00', category: 'Shopping', date: '2025-12-31' }],
    views: [{ month: 'Jan', filterCategory: 'Shopping', expectedRows: 2, expectedTotal: 30 }],
    note: 'Out-of-range handling unconfirmed (see above).',
  },
  {
    id: 'bd-postings-in-three-months-isolated',
    purpose: 'Food lines posted in Jan and Mar change only their own month; Feb is untouched',
    inputs: [
      { description: 'Jan snack', amount: '5.00', category: 'Food', date: '2026-01-10' },
      { description: 'Mar snack', amount: '6.00', category: 'Food', date: '2026-03-10' },
    ],
    views: [
      { month: 'Jan', filterCategory: 'Food', expectedRows: 3, expectedTotal: 21 },
      { month: 'Feb', filterCategory: 'Food', expectedRows: 2, expectedTotal: 16 },
      { month: 'Mar', filterCategory: 'Food', expectedRows: 3, expectedTotal: 22 },
    ],
  },
  {
    id: 'bd-search-scoped-to-posted-month',
    purpose: 'a unique Feb description is found by search in Feb and not in Mar',
    inputs: [{ description: 'Rent adjustment', amount: '100.00', category: 'Housing', date: '2026-02-05' }],
    views: [
      { month: 'Feb', filterCategory: 'Housing', searchTerm: 'rent adjustment', expectedRows: 1, expectedTotal: 100 },
      { month: 'Mar', filterCategory: 'Housing', searchTerm: 'rent adjustment', expectedRows: 0, expectedTotal: 0 },
    ],
    note: 'Total text for an empty result is unverified.',
  },
];
