import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Additional negative / boundary datasets for Expenses filter + search, generated
 * after PR #122. Data only: no spec consumes this file yet. Seeded figures come from
 * SEED in tests/helpers/expensesSetup.ts (Math.random stubbed to 0; per month:
 * Housing 1 x 1,200 | Food 2 x 8 | Transport 2 x 5 | Entertainment 2 x 10 |
 * Health 2 x 15 | Utilities 2 x 30 | Shopping 2 x 15 | Subscriptions 2 x 8).
 * Expected values are derived from the seed and the posted amounts; NOT executed.
 * Empty-state total text is intentionally not modelled (unverified).
 */
export interface FilterSearchNegativeScenario {
  id: string;
  purpose: string;
  /** Lines posted (in order) before the filter/search is applied. */
  inputs: Array<ExpenseInput & { category: ExpenseCategory }>;
  filterCategory: ExpenseCategory;
  searchTerm?: string;
  /** Rows the ledger should show in the viewed month (Mar unless noted). */
  expectedRows: number;
  /** Total the ledger should show; omitted when the result is the empty state. */
  expectedTotal?: number;
  /** True when the empty-state message should be visible. */
  expectEmptyState?: boolean;
  note?: string;
}

export const FILTER_SEARCH_NEGATIVE_EXTRA_SCENARIOS: FilterSearchNegativeScenario[] = [
  {
    id: 'neg-two-food-under-transport',
    purpose: 'several posted Food lines stay out of the Transport filter; seeded Transport figures unchanged',
    inputs: [
      { description: 'Neg lunch A', amount: '12.00', category: 'Food' },
      { description: 'Neg lunch B', amount: '18.00', category: 'Food' },
    ],
    filterCategory: 'Transport',
    expectedRows: 2,
    expectedTotal: 10,
  },
  {
    id: 'neg-large-housing-hidden-in-shopping',
    purpose: 'a large Housing posting must not inflate the Shopping filter total',
    inputs: [{ description: 'Neg big housing', amount: '2500.00', category: 'Housing' }],
    filterCategory: 'Shopping',
    expectedRows: 2,
    expectedTotal: 30,
  },
  {
    id: 'neg-description-names-other-category',
    purpose: 'description looks like another category name but the category field decides the filter',
    inputs: [{ description: 'Utilities bill', amount: '70.00', category: 'Food' }],
    filterCategory: 'Utilities',
    searchTerm: 'utilities bill',
    expectedRows: 0,
    expectEmptyState: true,
    note: 'Assumes seeded Utilities descriptions do not contain "utilities bill"; unverified.',
  },
  {
    id: 'neg-other-month-not-in-own-filter',
    purpose: 'a Shopping line dated in February is not shown in the March Shopping filter',
    inputs: [{ description: 'Neg feb shopping', amount: '44.00', category: 'Shopping', date: '2026-02-10' }],
    filterCategory: 'Shopping',
    expectedRows: 2,
    expectedTotal: 30,
    note: 'Assumes the default viewed month is Mar (as in the other scenarios).',
  },
  {
    id: 'neg-out-of-range-date-in-own-filter',
    purpose: 'a line dated outside Jan-Mar 2026 is in no period, so the own-category filter is unchanged',
    inputs: [{ description: 'Neg apr health', amount: '60.00', category: 'Health', date: '2026-04-01' }],
    filterCategory: 'Health',
    expectedRows: 2,
    expectedTotal: 30,
  },
  {
    id: 'neg-regex-chars-search',
    purpose: 'search with regex metacharacters must be treated as literal text, not match everything',
    inputs: [{ description: 'Neg plain entry', amount: '9.00', category: 'Entertainment' }],
    filterCategory: 'Entertainment',
    searchTerm: '.*',
    expectedRows: 0,
    expectEmptyState: true,
    note: 'Unverified: assumes search is a substring match and no seeded description contains ".*".',
  },
  {
    id: 'neg-whitespace-only-search-term',
    purpose: 'characterization: a whitespace-only search under a filter',
    inputs: [{ description: 'Neg spaced', amount: '5.00', category: 'Subscriptions' }],
    filterCategory: 'Subscriptions',
    searchTerm: '   ',
    expectedRows: 3,
    expectedTotal: 21,
    note: 'Unverified: assumes whitespace-only search is ignored/trimmed; if the app does not trim, expect the empty state instead.',
  },
];
