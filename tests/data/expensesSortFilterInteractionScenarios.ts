/**
 * Datasets for Expenses scenarios NOT covered by expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesStateEdgeScenarios.ts (generated after PR #117):
 * sort combined with category filter / search, sort surviving a filter change,
 * sort surviving a month change, and numeric sort of sub-dollar decimals.
 *
 * Data only: no spec consumes this file. NOT executed. Expectations assume the
 * behaviour documented in expensesStateEdgeScenarios.ts (sort/search/category filter
 * are component state; amount sort is numeric; first click on a column = desc).
 * Unverified: that sort state survives a category-filter change and a month change
 * (inferred from the same "state is not reset" reading; src/App.jsx was not re-read).
 *
 * Every amount within a seed is distinct, so no ordering depends on tie handling.
 * Only "QA-" tagged rows are asserted; seeded rows never contain that token.
 */
import type { ExpenseInput } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/** Four March rows: three Food (5 / 500 / 60) and one Shopping (50). */
export const SORT_FILTER_SEED: ExpenseInput[] = [
  { description: 'QA-Sf Low', amount: '5.00', category: 'Food', date: '2026-03-02' },
  { description: 'QA-Sf High', amount: '500.00', category: 'Food', date: '2026-03-09' },
  { description: 'QA-Sf Shop', amount: '50.00', category: 'Shopping', date: '2026-03-16' },
  { description: 'QA-Sf Mid', amount: '60.00', category: 'Food', date: '2026-03-23' },
];

export interface SortFilterScenario {
  id: string;
  purpose: string;
  /** Search typed in the box (always matches all SORT_FILTER_SEED rows) */
  search: string;
  /** Category filter applied before sorting ('All' = no category filter) */
  category: 'All' | 'Food' | 'Shopping';
  column: 'Date' | 'Category' | 'Amount';
  clicks: 1 | 2;
  expectedOrder: string[];
  expectedCount: number;
  /** Exact footer total of the filtered rows */
  expectedTotal: number;
}

/** Sort + category filter + search are all applied together on the same rows. */
export const SORT_FILTER_SCENARIOS: SortFilterScenario[] = [
  { id: 'sf-food-amount-desc', purpose: 'Food filter + amount desc lists only Food rows, largest first', search: 'QA-Sf', category: 'Food', column: 'Amount', clicks: 1, expectedOrder: ['QA-Sf High', 'QA-Sf Mid', 'QA-Sf Low'], expectedCount: 3, expectedTotal: 565 },
  { id: 'sf-food-amount-asc', purpose: 'Food filter + amount asc lists only Food rows, smallest first', search: 'QA-Sf', category: 'Food', column: 'Amount', clicks: 2, expectedOrder: ['QA-Sf Low', 'QA-Sf Mid', 'QA-Sf High'], expectedCount: 3, expectedTotal: 565 },
  { id: 'sf-all-amount-desc', purpose: 'no category filter + amount desc interleaves Shopping by numeric amount (500 > 60 > 50 > 5)', search: 'QA-Sf', category: 'All', column: 'Amount', clicks: 1, expectedOrder: ['QA-Sf High', 'QA-Sf Mid', 'QA-Sf Shop', 'QA-Sf Low'], expectedCount: 4, expectedTotal: 615 },
  { id: 'sf-all-date-asc', purpose: 'date asc (one click on the already-active Date column) orders by day of March', search: 'QA-Sf', category: 'All', column: 'Date', clicks: 1, expectedOrder: ['QA-Sf Low', 'QA-Sf High', 'QA-Sf Shop', 'QA-Sf Mid'], expectedCount: 4, expectedTotal: 615 },
];

/** Changing the category filter after sorting keeps the sort direction (state not reset). */
export const SORT_SURVIVES_FILTER_CHANGE_SCENARIO = {
  id: 'sf-sort-survives-category-change',
  purpose: 'amount desc stays active when the category filter changes from Food to All',
  search: 'QA-Sf',
  sort: { column: 'Amount' as const, clicks: 1 },
  steps: [
    { category: 'Food' as const, expectedOrder: ['QA-Sf High', 'QA-Sf Mid', 'QA-Sf Low'] },
    { category: 'All' as const, expectedOrder: ['QA-Sf High', 'QA-Sf Mid', 'QA-Sf Shop', 'QA-Sf Low'] },
  ],
};

/** Sort direction is component state, so it should carry over when the month changes. */
export const SORT_SURVIVES_MONTH_CHANGE_SCENARIO = {
  id: 'sf-sort-survives-month-change',
  purpose: 'amount desc set in March still orders February rows after switching month',
  search: 'QA-SfFeb',
  /** Added from the form with an explicit February date */
  inputs: [
    { description: 'QA-SfFeb Low', amount: '8.00', category: 'Food', date: '2026-02-04' },
    { description: 'QA-SfFeb High', amount: '80.00', category: 'Food', date: '2026-02-20' },
  ] as ExpenseInput[],
  sort: { column: 'Amount' as const, clicks: 1 },
  switchTo: 'Feb' as Month,
  expectedOrder: ['QA-SfFeb High', 'QA-SfFeb Low'],
  expectedTotal: 88,
};

/** Numeric (not lexical) ordering of sub-dollar and mixed-width amounts. */
export const DECIMAL_SORT_SEED: ExpenseInput[] = [
  { description: 'QA-Dec Fifty', amount: '0.50', category: 'Food', date: '2026-03-03' },
  { description: 'QA-Dec Five', amount: '0.05', category: 'Food', date: '2026-03-04' },
  { description: 'QA-Dec Ten', amount: '0.10', category: 'Food', date: '2026-03-05' },
  { description: 'QA-Dec Twelve', amount: '12.00', category: 'Food', date: '2026-03-06' },
  { description: 'QA-Dec Two', amount: '2.00', category: 'Food', date: '2026-03-07' },
];

export const DECIMAL_SORT_SCENARIOS = [
  { id: 'dec-amount-desc', purpose: '12 > 2 > 0.50 > 0.10 > 0.05 (a text sort would put "2.00" first)', search: 'QA-Dec', column: 'Amount' as const, clicks: 1 as const, expectedOrder: ['QA-Dec Twelve', 'QA-Dec Two', 'QA-Dec Fifty', 'QA-Dec Ten', 'QA-Dec Five'], expectedTotal: 14.65 },
  { id: 'dec-amount-asc', purpose: 'ascending: 0.05 < 0.10 < 0.50 < 2 < 12', search: 'QA-Dec', column: 'Amount' as const, clicks: 2 as const, expectedOrder: ['QA-Dec Five', 'QA-Dec Ten', 'QA-Dec Fifty', 'QA-Dec Two', 'QA-Dec Twelve'], expectedTotal: 14.65 },
];
