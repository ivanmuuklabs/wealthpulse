/**
 * Datasets for Expenses scenarios NOT covered by expensesScenarios.ts:
 * search, category filter, sorting, combined filters and month isolation.
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading ExpensesTab in src/App.jsx:
 *  - search is case-insensitive and matches description, category OR date text
 *  - category filter is exact; "All" shows everything
 *  - search + category filter are ANDed
 *  - footer shows "N transaction(s)" and "Total:" of the FILTERED rows
 *  - rows are scoped to the selected month (2026-MM prefix)
 *
 * Seeded rows are random (see tests/helpers/expensesSetup.ts), so every expectation
 * below is about the rows ADDED here. Use description tokens that cannot occur in
 * seeded descriptions (prefix "QA-") and assert on those rows only (or on the
 * filtered count/total when search is the unique token).
 */
import type { ExpenseInput } from './expensesScenarios';

export interface FilterSortSeed {
  /** Expenses to add before interacting; all in March 2026 unless date says otherwise. */
  seed: ExpenseInput[];
}

/** Three uniquely-tagged rows in different categories/dates/amounts. */
export const FILTER_SEED: ExpenseInput[] = [
  { description: 'QA-Alpha', amount: '10.00', category: 'Food', date: '2026-03-05' },
  { description: 'QA-Beta', amount: '250.50', category: 'Shopping', date: '2026-03-20' },
  { description: 'QA-Gamma', amount: '99.99', category: 'Food', date: '2026-03-12' },
];

export interface SearchScenario {
  id: string;
  purpose: string;
  query: string;
  /** Descriptions that must be visible (subset check) */
  expectVisible: string[];
  /** Descriptions that must NOT be visible */
  expectHidden: string[];
  /** When the query only matches seeded-free tokens, exact filtered count and total. */
  exactCount?: number;
  exactTotal?: number;
}

export const SEARCH_SCENARIOS: SearchScenario[] = [
  { id: 'srch-unique-token', purpose: 'unique token matches only the three added rows', query: 'QA-', expectVisible: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], expectHidden: [], exactCount: 3, exactTotal: 360.49 },
  { id: 'srch-case-insensitive', purpose: 'search ignores case', query: 'qa-alpha', expectVisible: ['QA-Alpha'], expectHidden: ['QA-Beta', 'QA-Gamma'], exactCount: 1, exactTotal: 10 },
  { id: 'srch-by-date', purpose: 'search matches the date text', query: '2026-03-20', expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'] },
  { id: 'srch-no-match', purpose: 'no results shows empty state, 0 transactions, $0.00 total', query: 'zzz-no-such-expense', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0, exactTotal: 0 },
];

export interface CategoryFilterScenario {
  id: string;
  purpose: string;
  category: 'All' | 'Food' | 'Shopping' | 'Housing';
  /** Optional search ANDed with the category filter */
  query?: string;
  expectVisible: string[];
  expectHidden: string[];
  exactCount?: number;
  exactTotal?: number;
}

export const CATEGORY_FILTER_SCENARIOS: CategoryFilterScenario[] = [
  { id: 'cat-shopping-only', purpose: 'category filter hides other categories (with unique token search)', category: 'Shopping', query: 'QA-', expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'], exactCount: 1, exactTotal: 250.5 },
  { id: 'cat-food-and-search', purpose: 'category AND search are combined', category: 'Food', query: 'QA-', expectVisible: ['QA-Alpha', 'QA-Gamma'], expectHidden: ['QA-Beta'], exactCount: 2, exactTotal: 109.99 },
  { id: 'cat-food-search-no-overlap', purpose: 'search for a row in another category yields empty state', category: 'Food', query: 'QA-Beta', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0, exactTotal: 0 },
  { id: 'cat-all-resets', purpose: 'switching back to All restores every row', category: 'All', query: 'QA-', expectVisible: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], expectHidden: [], exactCount: 3, exactTotal: 360.49 },
];

export interface SortScenario {
  id: string;
  purpose: string;
  column: 'Date' | 'Category' | 'Amount';
  /** Clicks on the header: 1 = first click (desc), 2 = second click (asc) */
  clicks: 1 | 2;
  /** Order of FILTER_SEED descriptions after filtering by search "QA-" */
  expectedOrder: string[];
}

/** First click on a column sorts descending; second click toggles to ascending (toggleSort). */
export const SORT_SCENARIOS: SortScenario[] = [
  { id: 'sort-amount-desc', purpose: 'amount descending', column: 'Amount', clicks: 1, expectedOrder: ['QA-Beta', 'QA-Gamma', 'QA-Alpha'] },
  { id: 'sort-amount-asc', purpose: 'amount ascending after second click', column: 'Amount', clicks: 2, expectedOrder: ['QA-Alpha', 'QA-Gamma', 'QA-Beta'] },
  { id: 'sort-date-asc', purpose: 'date: default is desc, so one click on Date (already active) toggles to asc', column: 'Date', clicks: 1, expectedOrder: ['QA-Alpha', 'QA-Gamma', 'QA-Beta'] },
  { id: 'sort-date-desc-default', purpose: 'default order (no click) is date descending', column: 'Date', clicks: 2, expectedOrder: ['QA-Beta', 'QA-Gamma', 'QA-Alpha'] },
  { id: 'sort-category-desc', purpose: 'category descending: Shopping before Food; ties not asserted', column: 'Category', clicks: 1, expectedOrder: ['QA-Beta'] },
];

export interface MonthIsolationScenario {
  id: string;
  purpose: string;
  add: ExpenseInput;
  /** Month the row is added from (form default date follows selected month) */
  visibleIn: 'Jan' | 'Feb' | 'Mar';
  hiddenIn: Array<'Jan' | 'Feb' | 'Mar'>;
}

export const MONTH_ISOLATION_SCENARIOS: MonthIsolationScenario[] = [
  { id: 'mon-jan-only', purpose: 'January row appears only under Jan', add: { description: 'QA-JanOnly', amount: '15.00', date: '2026-01-10' }, visibleIn: 'Jan', hiddenIn: ['Feb', 'Mar'] },
  { id: 'mon-feb-only', purpose: 'February row appears only under Feb', add: { description: 'QA-FebOnly', amount: '15.00', date: '2026-02-10' }, visibleIn: 'Feb', hiddenIn: ['Jan', 'Mar'] },
  { id: 'mon-mar-only', purpose: 'March row appears only under Mar', add: { description: 'QA-MarOnly', amount: '15.00', date: '2026-03-10' }, visibleIn: 'Mar', hiddenIn: ['Jan', 'Feb'] },
];

/** Same-day multi-category postings: footer total must equal the exact sum of the rows. */
export const MULTI_CATEGORY_TOTAL_SCENARIO = {
  id: 'multi-cat-total',
  inputs: [
    { description: 'QA-Multi Housing', amount: '100.10', category: 'Housing', date: '2026-03-02' },
    { description: 'QA-Multi Food', amount: '200.20', category: 'Food', date: '2026-03-02' },
    { description: 'QA-Multi Health', amount: '300.30', category: 'Health', date: '2026-03-02' },
  ] as ExpenseInput[],
  /** Filtering by search "QA-Multi" must show exactly these. Float-safe expected total. */
  expectedCount: 3,
  expectedTotal: 600.6,
};
