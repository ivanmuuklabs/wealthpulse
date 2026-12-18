/**
 * Datasets for Expenses behaviours NOT covered by expensesScenarios.ts or
 * expensesFilterSortScenarios.ts: numeric-vs-text amount sort, category sort with
 * distinct categories (no ties), filter persistence across month switches, adding a
 * row that the active filter hides, partial-date / category-text search and the
 * add-form default date after a month switch.
 *
 * Data only: no spec consumes this file. Not executed. Expectations are derived from
 * reading ExpensesTab / reducer in src/App.jsx (branch tests/expenses-filter-sort-happy-pr89):
 *  - search/category/sort are local useState and are NOT reset by the month buttons
 *  - search matches description, category OR date text (case-insensitive substring)
 *  - toggleSort: first click on a new column = desc, second = asc; default = date desc
 *  - amount sort compares numbers; category sort uses localeCompare on the name
 *  - the form date is initialised once on mount (selectedMonth at mount, day 15)
 *  - empty result: "No transactions found", "0 transactions", "Total: $0.00"
 *
 * Seeded rows are random (tests/helpers/expensesSetup.ts), so assert only on rows with the
 * unique "QA-" prefixes used here, or on counts/totals when the search is a unique token.
 */
import type { ExpenseInput } from './expensesScenarios';

/** Three rows with distinct categories and amounts of different digit lengths (March 2026). */
export const NUMERIC_SORT_SEED: ExpenseInput[] = [
  { description: 'QA-Num Small', amount: '9.50', category: 'Housing', date: '2026-03-03' },
  { description: 'QA-Num Mid', amount: '20.00', category: 'Health', date: '2026-03-11' },
  { description: 'QA-Num Big', amount: '100.00', category: 'Shopping', date: '2026-03-25' },
];

export interface OrderedSortScenario {
  id: string;
  purpose: string;
  /** Search applied first so only the seed rows remain. */
  query: string;
  column: 'Date' | 'Category' | 'Amount';
  /** Header clicks (1 = first click on a new column = desc; 2 = asc). */
  clicks: 1 | 2;
  /** Description order expected from the description column. */
  expectedOrder: string[];
  /** Why this would fail if broken. */
  regression: string;
}

export const NUMERIC_SORT_SCENARIOS: OrderedSortScenario[] = [
  { id: 'num-amount-desc', purpose: 'amount desc is numeric: 100.00 > 20.00 > 9.50', query: 'QA-Num', column: 'Amount', clicks: 1, expectedOrder: ['QA-Num Big', 'QA-Num Mid', 'QA-Num Small'], regression: 'text sort would put 9.50 first' },
  { id: 'num-amount-asc', purpose: 'amount asc is numeric: 9.50 < 20.00 < 100.00', query: 'QA-Num', column: 'Amount', clicks: 2, expectedOrder: ['QA-Num Small', 'QA-Num Mid', 'QA-Num Big'], regression: 'text sort would put 100.00 first' },
  { id: 'num-category-desc', purpose: 'category desc, no ties: Shopping, Housing, Health', query: 'QA-Num', column: 'Category', clicks: 1, expectedOrder: ['QA-Num Big', 'QA-Num Small', 'QA-Num Mid'], regression: 'category sort ignored or reversed' },
  { id: 'num-category-asc', purpose: 'category asc, no ties: Health, Housing, Shopping', query: 'QA-Num', column: 'Category', clicks: 2, expectedOrder: ['QA-Num Mid', 'QA-Num Small', 'QA-Num Big'], regression: 'category toggle does not flip direction' },
  { id: 'num-date-default', purpose: 'default order (no click) is date desc: 25th, 11th, 3rd', query: 'QA-Num', column: 'Date', clicks: 1, expectedOrder: ['QA-Num Mid', 'QA-Num Small', 'QA-Num Big'].length ? ['QA-Num Big', 'QA-Num Mid', 'QA-Num Small'] : [], regression: 'default sort not date desc (NOTE: assert WITHOUT clicking; the click count here is informational only)' },
];

/** Sum of NUMERIC_SORT_SEED: 9.50 + 20.00 + 100.00. */
export const NUMERIC_SORT_TOTAL = 129.5;

/** Sort must keep applying to rows added afterwards. */
export const SORT_THEN_ADD_SCENARIO = {
  id: 'sort-then-add',
  purpose: 'with Amount desc active, a newly added larger row appears first',
  query: 'QA-Num',
  column: 'Amount' as const,
  clicks: 1 as const,
  add: { description: 'QA-Num Huge', amount: '500.00', category: 'Food', date: '2026-03-14' } as ExpenseInput,
  expectedOrder: ['QA-Num Huge', 'QA-Num Big', 'QA-Num Mid', 'QA-Num Small'],
  expectedTotal: 629.5,
};

/** Filters are not reset by the month buttons. */
export const FILTER_PERSISTENCE_SCENARIO = {
  id: 'filter-persists-across-months',
  purpose: 'search text survives a month switch; other month shows the empty state; returning restores the row',
  add: { description: 'QA-Persist', amount: '42.00', category: 'Food', date: '2026-03-08' } as ExpenseInput,
  query: 'QA-Persist',
  otherMonth: 'Feb' as const,
  homeMonth: 'Mar' as const,
  expectedInOther: { count: 0, total: 0 },
  expectedInHome: { count: 1, total: 42 },
};

/** Adding a row the active filter hides must not change the visible list or total. */
export const ADD_HIDDEN_BY_FILTER_SCENARIO = {
  id: 'add-row-hidden-by-active-filter',
  purpose: 'row added in Food while Shopping filter is active stays hidden until the filter is cleared',
  activeCategory: 'Shopping' as const,
  query: 'QA-Hidden',
  add: { description: 'QA-Hidden Food', amount: '30.00', category: 'Food', date: '2026-03-09' } as ExpenseInput,
  expectedWhileFiltered: { count: 0, total: 0 },
  expectedAfterAll: { count: 1, total: 30 },
};

export interface SearchVisibilityScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  query: string;
  expectVisible: string[];
  expectHidden: string[];
}

/** Count-agnostic: seeded rows can also match these queries, so only QA rows are asserted. */
export const SEARCH_VISIBILITY_SCENARIOS: SearchVisibilityScenario[] = [
  {
    id: 'srch-category-text',
    purpose: 'search matches the category name even when the description does not contain it',
    seed: NUMERIC_SORT_SEED,
    query: 'shopping',
    expectVisible: ['QA-Num Big'],
    expectHidden: ['QA-Num Small', 'QA-Num Mid'],
  },
  {
    id: 'srch-partial-date',
    purpose: 'partial date text (2026-03-1) matches 10th and 19th but not the 20th',
    seed: [
      { description: 'QA-Date A', amount: '5.00', category: 'Food', date: '2026-03-10' },
      { description: 'QA-Date B', amount: '6.00', category: 'Food', date: '2026-03-19' },
      { description: 'QA-Date C', amount: '7.00', category: 'Food', date: '2026-03-20' },
    ],
    query: '2026-03-1',
    expectVisible: ['QA-Date A', 'QA-Date B'],
    expectHidden: ['QA-Date C'],
  },
];

/**
 * Characterization: the form date is set once on mount (day 15 of the month selected at that
 * time). After switching month, a row added WITHOUT an explicit date lands in the original month.
 * Desired policy (follow selected month) is unconfirmed; treat as a known-behaviour probe.
 */
export const STALE_FORM_DATE_SCENARIO = {
  id: 'form-default-date-after-month-switch',
  purpose: 'default date does not follow the month selected after the tab was opened',
  startMonth: 'Mar' as const,
  switchTo: 'Feb' as const,
  add: { description: 'QA-StaleDate', amount: '11.00', category: 'Food' } as ExpenseInput, // no date
  expectedDateValue: '2026-03-15',
  visibleIn: 'Mar' as const,
  hiddenIn: 'Feb' as const,
  note: 'Unconfirmed policy: may be a product defect rather than intended behaviour.',
};
