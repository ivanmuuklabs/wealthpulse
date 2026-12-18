import type { PeriodFilterScenario } from './expensesPeriodFilterScenarios';

/**
 * Additional Expenses datasets generated after PR #123. They complement
 * PERIOD_FILTER_SCENARIOS (same shape, same flow) with cases it does not hold:
 * the Jan view, a Mar line absent from Feb, a line in another month of the same
 * category, Housing (single-seed category) in Feb, search inside a period + filter,
 * a pre-range date under All, and ascending Amount sort.
 *
 * Baseline (tests/helpers/expensesSetup.ts SEED, Math.random stubbed to 0): every
 * month Jan-Mar holds 15 lines / $1,382.00; SEED.byCategory gives per-category
 * counts/totals (Food 2/16, Transport 2/10, Health 2/30, Housing 1/1200).
 * Expected values are derived from the seed and the posted amounts, NOT executed.
 * Data only: no spec consumes this file yet. `src/App.jsx` was not read for this
 * file; entries with a `note` rely on assumptions.
 */
export const PERIOD_VIEW_SCENARIOS: PeriodFilterScenario[] = [
  {
    id: 'pv-jan-last-day-all',
    purpose: 'a Jan 31 line is counted in the Jan view with no category filter',
    inputs: [{ description: 'Jan 31 utilities top-up', amount: '10.00', category: 'Utilities', date: '2026-01-31' }],
    viewMonth: 'Jan', filterCategory: 'All',
    expectedRows: 16, expectedTotal: 1392,
  },
  {
    id: 'pv-mar-line-absent-in-feb',
    purpose: 'a Mar-dated (default date) Health line must not appear in Feb under the Health filter',
    inputs: [{ description: 'Pharmacy', amount: '20.00', category: 'Health' }],
    viewMonth: 'Feb', filterCategory: 'Health',
    expectedRows: 2, expectedTotal: 30,
  },
  {
    id: 'pv-jan-line-in-jan-food',
    purpose: 'a Jan line is counted under Jan + Food and posting in another month does not change it',
    inputs: [
      { description: 'Jan groceries', amount: '22.00', category: 'Food', date: '2026-01-10' },
      { description: 'Feb groceries', amount: '30.00', category: 'Food', date: '2026-02-10' },
    ],
    viewMonth: 'Jan', filterCategory: 'Food',
    expectedRows: 3, expectedTotal: 38,
  },
  {
    id: 'pv-housing-feb',
    purpose: 'single-seed category (1 row) grows to 2 in Feb under its own filter',
    inputs: [{ description: 'Rent deposit', amount: '500.00', category: 'Housing', date: '2026-02-15' }],
    viewMonth: 'Feb', filterCategory: 'Housing',
    expectedRows: 2, expectedTotal: 1700,
  },
  {
    id: 'pv-search-in-feb-food',
    purpose: 'search finds a unique Feb line inside Feb + Food',
    inputs: [{ description: 'Feb brunch', amount: '18.00', category: 'Food', date: '2026-02-12' }],
    viewMonth: 'Feb', filterCategory: 'Food', searchTerm: 'brunch',
    expectedRows: 1, expectedTotal: 18,
  },
  {
    id: 'pv-before-range-date-under-all',
    purpose: 'a Dec 2025 line is accepted but the Mar view with no filter is unchanged',
    inputs: [{ description: 'Dec 31 2025 expense', amount: '15.00', category: 'Food', date: '2025-12-31' }],
    viewMonth: 'Mar', filterCategory: 'All',
    expectedRows: 15, expectedTotal: 1382,
    note: 'Follows per-before-range characterization in expensesScenarios.ts; policy for out-of-range dates is not confirmed.',
  },
  {
    id: 'pv-sort-amount-ascending-in-filter',
    purpose: 'Amount sort clicked twice (smallest first) inside a filter puts a seeded 5.00 line on top, not the posted line',
    inputs: [{ description: 'Airport shuttle', amount: '35.50', category: 'Transport' }],
    filterCategory: 'Transport',
    sortBy: { column: 'Amount', clicks: 2 },
    expectedRows: 3, expectedTotal: 45.5, expectedFirstAmount: 5,
    note: 'Assumes the second click toggles to ascending (first click = largest first, per pf-sort-amount-in-filter); verify against ExpensesPage/sorting spec.',
  },
];
