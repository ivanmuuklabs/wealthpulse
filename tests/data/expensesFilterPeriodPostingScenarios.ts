import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Lines posted with an EXPLICIT date, then viewed through a month selector AND a
 * category filter (optionally a search). Complements FILTER_SEARCH_COMBO_SCENARIOS
 * (PR #97), which only uses the default date (Mar).
 *
 * Seed per month (tests/helpers/expensesSetup.ts, Math.random stubbed to 0):
 *   Housing 1/1200 | Food 2/16 | Transport 2/10 | Entertainment 2/20
 *   Health 2/30 | Utilities 2/60 | Shopping 2/30 | Subscriptions 2/16
 * Seeded lines are dated the 1st of each month, so the dates used here (10th, 12th,
 * 20th, 28th) never collide with a seed row in a date-fragment search.
 *
 * Basis: the existing search.filter spec asserts that the category filter stays
 * applied when the period changes and that search matches a date fragment.
 * Expected values are derived from SEED + amounts posted; NOT executed.
 */
export type ViewMonth = 'Jan' | 'Feb' | 'Mar';

export interface FilterPeriodPostingScenario {
  id: string;
  purpose: string;
  /** Lines posted through the form (each with an explicit date). */
  inputs: (ExpenseInput & { category: ExpenseCategory; date: string })[];
  viewMonth: ViewMonth;
  filterCategory: ExpenseCategory;
  /** Typed after month and filter are set. */
  searchTerm?: string;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

export const FILTER_PERIOD_POSTING_SCENARIOS: FilterPeriodPostingScenario[] = [
  { id: 'fpp-food-feb-own-month', purpose: 'Feb-dated Food line counted in Feb under the Food filter', inputs: [{ description: 'Feb groceries', amount: '22.50', category: 'Food', date: '2026-02-10' }], viewMonth: 'Feb', filterCategory: 'Food', expectedRows: 3, expectedTotal: 38.5 },
  { id: 'fpp-food-feb-other-month', purpose: 'same Feb Food line is absent in Mar under the Food filter (seed only)', inputs: [{ description: 'Feb groceries', amount: '22.50', category: 'Food', date: '2026-02-10' }], viewMonth: 'Mar', filterCategory: 'Food', expectedRows: 2, expectedTotal: 16 },
  { id: 'fpp-shopping-jan-own-month', purpose: 'Jan-dated Shopping line counted in Jan under the Shopping filter', inputs: [{ description: 'Jan gadget', amount: '80.00', category: 'Shopping', date: '2026-01-20' }], viewMonth: 'Jan', filterCategory: 'Shopping', expectedRows: 3, expectedTotal: 110 },
  { id: 'fpp-shopping-jan-other-month', purpose: 'same Jan Shopping line is absent in Feb under the Shopping filter (seed only)', inputs: [{ description: 'Jan gadget', amount: '80.00', category: 'Shopping', date: '2026-01-20' }], viewMonth: 'Feb', filterCategory: 'Shopping', expectedRows: 2, expectedTotal: 30 },
  { id: 'fpp-utilities-two-postings', purpose: 'two postings in one category/month accumulate under the filter (cent-level sum)', inputs: [
    { description: 'Water top-up', amount: '12.50', category: 'Utilities', date: '2026-03-12' },
    { description: 'Gas top-up', amount: '7.25', category: 'Utilities', date: '2026-03-12' },
  ], viewMonth: 'Mar', filterCategory: 'Utilities', expectedRows: 4, expectedTotal: 79.75 },
  { id: 'fpp-transport-date-search-in-filter', purpose: 'date-fragment search inside month + category filter finds only the posted line', inputs: [{ description: 'Quarter close', amount: '15.00', category: 'Transport', date: '2026-02-28' }], viewMonth: 'Feb', filterCategory: 'Transport', searchTerm: '02-28', expectedRows: 1, expectedTotal: 15 },
  { id: 'fpp-out-of-range-date-hidden', purpose: 'Dec-2025 Health line is not counted in any month under the Health filter (characterization)', inputs: [{ description: 'Dec checkup', amount: '45.00', category: 'Health', date: '2025-12-31' }], viewMonth: 'Mar', filterCategory: 'Health', expectedRows: 2, expectedTotal: 30, note: 'Matches PERIOD_SCENARIOS per-before-range (visibleIn null); desired policy unconfirmed.' },
];
