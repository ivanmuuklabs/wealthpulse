/**
 * Datasets for Expenses scenarios NOT covered by expensesScenarios.ts or
 * expensesFilterSortScenarios.ts (generated after PR #90).
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading ExpensesTab in src/App.jsx (branch tests/expenses-filter-sort-specs-pr86):
 *  - sort amount compares numbers (b.amount - a.amount), date/category use localeCompare
 *  - first click on a new column = desc; clicking the active column toggles direction
 *  - search / category filter / sort are component state and are NOT reset when the
 *    month buttons change (only monthTxns changes)
 *  - search = case-insensitive substring of description OR category OR date, NOT trimmed
 *  - footer count/total are computed from the filtered rows
 *
 * Seeded rows are random, so every expectation concerns rows ADDED here. All
 * descriptions use the "QA-" prefix, which never occurs in seeded descriptions.
 * Search terms that also match seeded categories/dates (e.g. "shop", "2026-03")
 * therefore only support visible/hidden checks on QA rows, never exact counts.
 */
import type { ExpenseInput } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/**
 * Amounts chosen so a string comparison would give a different order than a numeric
 * one ("9.99" > "1000.00" > "100.00" as strings). Distinct categories and dates make
 * every sort fully deterministic (no ties).
 */
export const SORT_TYPE_SEED: ExpenseInput[] = [
  { description: 'QA-Nine', amount: '9.99', category: 'Shopping', date: '2026-03-01' },
  { description: 'QA-Hundred', amount: '100.00', category: 'Food', date: '2026-03-15' },
  { description: 'QA-Thousand', amount: '1000.00', category: 'Housing', date: '2026-03-31' },
];

export interface TypeSortScenario {
  id: string;
  purpose: string;
  column: 'Date' | 'Category' | 'Amount';
  clicks: 1 | 2;
  /** Full order of SORT_TYPE_SEED descriptions after searching "QA-" */
  expectedOrder: string[];
}

export const TYPE_SORT_SCENARIOS: TypeSortScenario[] = [
  { id: 'sort-amount-numeric-desc', purpose: 'amount sorts numerically, not as text (1000 > 100 > 9.99)', column: 'Amount', clicks: 1, expectedOrder: ['QA-Thousand', 'QA-Hundred', 'QA-Nine'] },
  { id: 'sort-amount-numeric-asc', purpose: 'amount ascending is numeric (9.99 < 100 < 1000)', column: 'Amount', clicks: 2, expectedOrder: ['QA-Nine', 'QA-Hundred', 'QA-Thousand'] },
  { id: 'sort-category-asc-full', purpose: 'category ascending: Food, Housing, Shopping (no ties)', column: 'Category', clicks: 2, expectedOrder: ['QA-Hundred', 'QA-Thousand', 'QA-Nine'] },
  { id: 'sort-category-desc-full', purpose: 'category descending: Shopping, Housing, Food (no ties)', column: 'Category', clicks: 1, expectedOrder: ['QA-Nine', 'QA-Thousand', 'QA-Hundred'] },
  { id: 'sort-date-month-edges', purpose: 'date ascending across first, middle and last day of March', column: 'Date', clicks: 1, expectedOrder: ['QA-Nine', 'QA-Hundred', 'QA-Thousand'] },
];

/** Sort direction toggles per column; switching column resets to desc. */
export const SORT_TOGGLE_SCENARIO = {
  id: 'sort-switch-column-resets-desc',
  purpose: 'after Amount asc (2 clicks), one click on Category starts at desc, not asc',
  steps: [
    { column: 'Amount' as const, clicks: 2 },
    { column: 'Category' as const, clicks: 1 },
  ],
  /** Order after the steps, using SORT_TYPE_SEED */
  expectedOrder: ['QA-Nine', 'QA-Thousand', 'QA-Hundred'],
};

export interface SearchEdgeScenario {
  id: string;
  purpose: string;
  query: string;
  /** QA rows (from FILTER_SEED in expensesFilterSortScenarios.ts) that must be visible */
  expectVisible: string[];
  expectHidden: string[];
  /** Only set when the query cannot match any seeded row */
  exactCount?: number;
}

/** Use with FILTER_SEED: Alpha Food 2026-03-05, Beta Shopping 2026-03-20, Gamma Food 2026-03-12. */
export const SEARCH_EDGE_SCENARIOS: SearchEdgeScenario[] = [
  { id: 'srch-leading-space', purpose: 'query is not trimmed: " QA-Alpha" (leading space) matches nothing', query: ' QA-Alpha', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0 },
  { id: 'srch-regex-chars', purpose: 'regex metacharacters are literal text, not a pattern', query: 'QA-.*', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0 },
  { id: 'srch-category-text', purpose: 'search matches the category name (case-insensitive), not only description', query: 'SHOPPING', expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'] },
  { id: 'srch-partial-date', purpose: 'search matches a partial date (day 12)', query: '2026-03-12', expectVisible: ['QA-Gamma'], expectHidden: ['QA-Alpha', 'QA-Beta'] },
  { id: 'srch-partial-description', purpose: 'mid-word substring of a description matches', query: 'a-bet', expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'] },
  { id: 'srch-clear-restores', purpose: 'after a no-match query shows the empty state, clearing the search restores the rows', query: 'zzz-none', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0 },
];

export interface FilterPersistenceScenario {
  id: string;
  purpose: string;
  /** Rows added in March (default form month) before interacting */
  seed: ExpenseInput[];
  category: 'Food' | 'Shopping' | 'Housing';
  query: string;
  /** Switch to this month after setting the filters */
  switchTo: Month;
  /** Row added in switchTo month (while filters are active) and expected visible there */
  addedInSwitchedMonth: ExpenseInput;
  /** Expected: filters stay applied; this March row stays hidden after switching back */
  expectFiltersStillSet: { category: string; query: string };
}

/**
 * Filters live in component state, so they survive month changes. The row added in
 * the other month matches both filters and must be listed; seeded rows of that
 * month that do not match "QA-" must not be.
 */
export const FILTER_PERSISTENCE_SCENARIOS: FilterPersistenceScenario[] = [
  {
    id: 'persist-filters-across-month',
    purpose: 'category + search stay applied after switching month',
    seed: [{ description: 'QA-PersistMar', amount: '20.00', category: 'Food', date: '2026-03-10' }],
    category: 'Food',
    query: 'QA-',
    switchTo: 'Feb',
    addedInSwitchedMonth: { description: 'QA-PersistFeb', amount: '30.00', category: 'Food', date: '2026-02-10' },
    expectFiltersStillSet: { category: 'Food', query: 'QA-' },
  },
];

/** Filtered footer must use exact cent math even when float sums drift (0.1 + 0.2). */
export const FILTERED_FLOAT_TOTAL_SCENARIO = {
  id: 'filtered-float-total',
  purpose: 'footer total of a filtered subset equals exact decimal sum',
  inputs: [
    { description: 'QA-Cent A', amount: '0.10', category: 'Utilities', date: '2026-03-03' },
    { description: 'QA-Cent B', amount: '0.20', category: 'Utilities', date: '2026-03-04' },
    { description: 'QA-Cent C', amount: '0.30', category: 'Food', date: '2026-03-05' },
  ] as ExpenseInput[],
  /** search "QA-Cent": 3 rows / $0.60 ; adding category Utilities: 2 rows / $0.30 */
  search: 'QA-Cent',
  all: { count: 3, total: 0.6 },
  utilitiesOnly: { count: 2, total: 0.3 },
};

/** Matching rows from different months must not leak into each other's filtered totals. */
export const FILTERED_MONTH_TOTAL_SCENARIO = {
  id: 'filtered-total-per-month',
  purpose: 'with the same search active, each month footer sums only that month',
  search: 'QA-Span',
  inputs: [
    { description: 'QA-Span Jan', amount: '11.00', category: 'Health', date: '2026-01-15' },
    { description: 'QA-Span Feb', amount: '22.00', category: 'Health', date: '2026-02-15' },
    { description: 'QA-Span Mar', amount: '33.00', category: 'Health', date: '2026-03-15' },
  ] as ExpenseInput[],
  expected: [
    { month: 'Jan' as Month, count: 1, total: 11 },
    { month: 'Feb' as Month, count: 1, total: 22 },
    { month: 'Mar' as Month, count: 1, total: 33 },
  ],
};

/** Same-day rows with identical amounts: both must be listed, none collapsed, total doubles. */
export const SAME_DAY_SAME_AMOUNT_SCENARIO = {
  id: 'same-day-same-amount',
  purpose: 'two different descriptions with identical date/amount/category are both listed',
  search: 'QA-Twin',
  inputs: [
    { description: 'QA-Twin One', amount: '75.25', category: 'Transport', date: '2026-03-18' },
    { description: 'QA-Twin Two', amount: '75.25', category: 'Transport', date: '2026-03-18' },
  ] as ExpenseInput[],
  expectedCount: 2,
  expectedTotal: 150.5,
};
