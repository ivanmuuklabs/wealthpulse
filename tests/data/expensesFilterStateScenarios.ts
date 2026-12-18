/**
 * Additional datasets for the Expenses tab, generated after PR #103.
 * Complements expensesScenarios.ts and expensesSearchSortScenarios.ts with data
 * for areas those files do not cover: per-category filter baselines, filter state
 * across month switches, search over the date column per month, sort combined with
 * the category filter, sort persistence after adding a line, and the empty-state
 * round trip. Data only: no spec consumes it yet.
 *
 * Basis: ExpensesTab in src/App.jsx (main), where
 *  - the pipeline is month -> category filter -> search -> sort, and the footer
 *    count/total are computed from the filtered list;
 *  - search/category/sort state is local to ExpensesTab and is NOT reset by the
 *    month buttons (SET_MONTH only changes selectedMonth);
 *  - Date is the default sort (desc), so the FIRST Date header click gives asc;
 *    Amount/Category start with desc on the first click.
 * Seeded baseline (Math.random stubbed to 0, per tests/helpers/expensesSetup.ts):
 * per month 15 lines / $1,382.00; Food = 2 lines of $8.00 ("Whole Foods").
 * NOT executed: expectations are derived from source reading.
 */

import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

/**
 * Header clicks needed to reach a direction from the initial state (Date/desc).
 * Use this instead of the raw `clicks` field of SORT_SCENARIOS for Date: it
 * resolves the off-by-one noted in PR #103.
 */
export const CLICKS_FROM_DEFAULT = {
  Date: { desc: 0, asc: 1 },
  Amount: { desc: 1, asc: 2 },
  Category: { desc: 1, asc: 2 },
} as const;

/** Seeded per-category rows/totals for the category filter (one month, stubbed random). */
export const CATEGORY_FILTER_BASELINE: { category: ExpenseCategory; expectedRows: number; expectedTotal: number }[] = [
  { category: 'Housing', expectedRows: 1, expectedTotal: 1200 },
  { category: 'Food', expectedRows: 2, expectedTotal: 16 },
  { category: 'Transport', expectedRows: 2, expectedTotal: 10 },
  { category: 'Entertainment', expectedRows: 2, expectedTotal: 20 },
  { category: 'Health', expectedRows: 2, expectedTotal: 30 },
  { category: 'Utilities', expectedRows: 2, expectedTotal: 60 },
  { category: 'Shopping', expectedRows: 2, expectedTotal: 30 },
  { category: 'Subscriptions', expectedRows: 2, expectedTotal: 16 },
];

/** Category filter interacting with lines added in-session. */
export interface CategoryAddScenario {
  id: string;
  purpose: string;
  filter: ExpenseCategory;
  seed: ExpenseInput[];
  expectedRows: number;
  expectedTotal: number;
}

export const CATEGORY_ADD_SCENARIOS: CategoryAddScenario[] = [
  {
    id: 'catadd-same-category-visible',
    purpose: 'a Food line added under the Food filter shows up and moves the footer',
    filter: 'Food',
    seed: [{ description: 'Food extra', amount: '44.00', category: 'Food', date: '2026-03-15' }],
    expectedRows: 3,
    expectedTotal: 60,
  },
  {
    id: 'catadd-other-category-hidden',
    purpose: 'a Health line added under the Food filter stays hidden; footer unchanged',
    filter: 'Food',
    seed: [{ description: 'Health hidden', amount: '99.00', category: 'Health', date: '2026-03-15' }],
    expectedRows: 2,
    expectedTotal: 16,
  },
];

/** Filter state surviving a month switch (state lives in ExpensesTab, not reset by SET_MONTH). */
export interface FilterAcrossMonthScenario {
  id: string;
  purpose: string;
  category?: ExpenseCategory;
  query?: string;
  /** Months visited in order, with the rows/total expected under the active filter. */
  visits: { month: 'Jan' | 'Feb' | 'Mar'; expectedRows: number; expectedTotal: number }[];
  note?: string;
}

export const FILTER_ACROSS_MONTH_SCENARIOS: FilterAcrossMonthScenario[] = [
  {
    id: 'fam-category-persists',
    purpose: 'Food filter stays applied when switching Mar -> Jan -> Feb',
    category: 'Food',
    visits: [
      { month: 'Jan', expectedRows: 2, expectedTotal: 16 },
      { month: 'Feb', expectedRows: 2, expectedTotal: 16 },
    ],
  },
  {
    id: 'fam-search-persists',
    purpose: '"netflix" query stays applied across months (2 seeded Netflix lines per month)',
    query: 'netflix',
    visits: [
      { month: 'Jan', expectedRows: 2, expectedTotal: 16 },
      { month: 'Feb', expectedRows: 2, expectedTotal: 16 },
    ],
    note: 'Relies on seeded Subscriptions description index 0 = "Netflix" for every month.',
  },
];

/** Search over the date column is scoped by the selected month first. */
export const DATE_SEARCH_PERIOD_SCENARIOS = [
  {
    id: 'dsp-own-month-prefix',
    purpose: 'query "2026-03" in March matches every March line',
    month: 'Mar' as const,
    query: '2026-03',
    expectedRows: 15,
    expectedTotal: 1382,
  },
  {
    id: 'dsp-other-month-prefix',
    purpose: 'query "2026-03" in January matches nothing (month filter applies before search)',
    month: 'Jan' as const,
    query: '2026-03',
    expectedRows: 0,
    expectedTotal: 0,
  },
];

/** Sort combined with the category filter (distinctive added lines make order checkable). */
export interface FilteredSortScenario {
  id: string;
  purpose: string;
  filter: ExpenseCategory;
  seed: ExpenseInput[];
  column: 'Amount';
  direction: 'desc' | 'asc';
  /** Relative order of the added lines among the filtered rows. */
  expectedOrder: string[];
  expectedRows: number;
  expectedTotal: number;
}

export const FILTERED_SORT_SCENARIOS: FilteredSortScenario[] = [
  {
    id: 'fsort-food-amount-desc',
    purpose: 'under the Food filter, largest added Food line is first, smallest after it (desc)',
    filter: 'Food',
    seed: [
      { description: 'Food tiny', amount: '0.01', category: 'Food', date: '2026-03-15' },
      { description: 'Food huge', amount: '500', category: 'Food', date: '2026-03-15' },
    ],
    column: 'Amount',
    direction: 'desc',
    expectedOrder: ['Food huge', 'Food tiny'],
    expectedRows: 4,
    expectedTotal: 516.01,
  },
  {
    id: 'fsort-food-amount-asc',
    purpose: 'same data ascending: tiny before huge',
    filter: 'Food',
    seed: [
      { description: 'Food tiny', amount: '0.01', category: 'Food', date: '2026-03-15' },
      { description: 'Food huge', amount: '500', category: 'Food', date: '2026-03-15' },
    ],
    column: 'Amount',
    direction: 'asc',
    expectedOrder: ['Food tiny', 'Food huge'],
    expectedRows: 4,
    expectedTotal: 516.01,
  },
];

/** Sort order must hold after a line is added while a sort is already active. */
export const SORT_PERSISTENCE_SCENARIO = {
  id: 'sortp-amount-desc-then-add',
  purpose: 'with Amount desc active, a newly added large line appears first',
  column: 'Amount' as const,
  clicksBeforeAdd: 1,
  add: { description: 'Late whale', amount: '5000', category: 'Shopping' as ExpenseCategory, date: '2026-03-15' } as ExpenseInput,
  expectedFirstDescription: 'Late whale',
  expectedRows: 16,
  expectedTotal: 6382,
};

/** Empty-state round trip: no match, then clearing the query restores the full month. */
export const EMPTY_STATE_ROUND_TRIP = {
  id: 'empty-roundtrip',
  purpose: 'no-match query shows the empty state; clearing it restores 15 rows and $1,382.00',
  query: 'zzz-no-such-vendor',
  emptyRows: 0,
  emptyTotal: 0,
  restoredRows: 15,
  restoredTotal: 1382,
};

/** Out-of-range lines must stay invisible even under an active search (characterization). */
export const OUT_OF_RANGE_SEARCH_SCENARIOS = [
  {
    id: 'oor-april-search',
    purpose: 'April line is in no period, so searching for it in March finds nothing',
    seed: { description: 'April probe', amount: '10', date: '2026-04-01' } as ExpenseInput,
    month: 'Mar' as const,
    query: 'april probe',
    expectedRows: 0,
    expectedTotal: 0,
  },
  {
    id: 'oor-prior-year-march',
    purpose: 'a March-2025 line does not appear under March 2026 search',
    seed: { description: 'Prior year probe', amount: '10', date: '2025-03-15' } as ExpenseInput,
    month: 'Mar' as const,
    query: 'prior year probe',
    expectedRows: 0,
    expectedTotal: 0,
    note: 'getMonthTransactions hardcodes the "2026-" prefix, so this is derived from source; confirm in a run.',
  },
];
