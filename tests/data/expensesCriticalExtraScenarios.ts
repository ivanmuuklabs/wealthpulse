/**
 * Additional datasets for critical Expenses scenarios NOT covered by
 * expensesScenarios.ts or expensesFilterSortScenarios.ts.
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading ExpensesTab / reducer / getMonthTransactions in src/App.jsx (main):
 *  - catFilter, search and sort are component state: they are NOT reset when the
 *    month button changes (only `selectedMonth` changes)
 *  - search = case-insensitive substring over description OR category OR date text
 *    (plain `includes`, no regex)
 *  - month scope = date startsWith `2026-MM`
 *  - sort ties: Array.sort is stable, so equal keys keep the previous (date desc) order
 *
 * Seeded rows are random (see tests/helpers/expensesSetup.ts), so every expectation
 * is about the rows ADDED here. Descriptions use the "QA-" prefix and never contain
 * words used by seeded descriptions.
 */
import type { ExpenseInput } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/** Filters/search survive a month switch: rows from the new month must still obey them. */
export interface FilterPersistenceScenario {
  id: string;
  purpose: string;
  /** Rows added (one per month, via explicit dates). */
  seed: ExpenseInput[];
  category: 'Food' | 'Shopping';
  query: string;
  /** Month to switch to after applying the filter. */
  switchTo: Month;
  expectVisible: string[];
  expectHidden: string[];
  /** Footer after the switch, counting only rows whose description starts with the query. */
  exactCount: number;
  exactTotal: number;
}

export const FILTER_PERSISTENCE_SCENARIOS: FilterPersistenceScenario[] = [
  {
    id: 'persist-category-across-month',
    purpose: 'Food filter + QA-Persist search stay active after switching Mar -> Jan',
    seed: [
      { description: 'QA-Persist Jan Food', amount: '12.34', category: 'Food', date: '2026-01-08' },
      { description: 'QA-Persist Jan Shop', amount: '45.66', category: 'Shopping', date: '2026-01-09' },
      { description: 'QA-Persist Mar Food', amount: '20.00', category: 'Food', date: '2026-03-08' },
    ],
    category: 'Food',
    query: 'QA-Persist',
    switchTo: 'Jan',
    expectVisible: ['QA-Persist Jan Food'],
    expectHidden: ['QA-Persist Jan Shop', 'QA-Persist Mar Food'],
    exactCount: 1,
    exactTotal: 12.34,
  },
];

/** Search semantics that differ from a plain description match. */
export interface SearchSemanticsScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  query: string;
  expectVisible: string[];
  expectHidden: string[];
  exactCount: number;
  exactTotal: number;
}

export const SEARCH_SEMANTICS_SCENARIOS: SearchSemanticsScenario[] = [
  {
    id: 'srch-regex-chars-literal',
    purpose: 'regex metacharacters in the query are matched literally (plain includes)',
    seed: [
      { description: 'QA-Rx (a+b)*', amount: '7.00', category: 'Food', date: '2026-03-06' },
      { description: 'QA-Rx aab', amount: '8.00', category: 'Food', date: '2026-03-07' },
    ],
    query: '(a+b)*',
    expectVisible: ['QA-Rx (a+b)*'],
    expectHidden: ['QA-Rx aab'],
    exactCount: 1,
    exactTotal: 7,
  },
  {
    id: 'srch-partial-date',
    purpose: 'partial date text (MM-DD) matches the date column of added rows only',
    seed: [
      { description: 'QA-Day A', amount: '3.00', category: 'Food', date: '2026-03-27' },
      { description: 'QA-Day B', amount: '4.00', category: 'Food', date: '2026-03-28' },
    ],
    query: '2026-03-27',
    expectVisible: ['QA-Day A'],
    expectHidden: ['QA-Day B'],
    // Seeded rows may share the date (random), so assert visibility only; do not use count/total.
    exactCount: -1,
    exactTotal: -1,
  },
  {
    id: 'srch-category-text-not-description',
    purpose: 'a row is found by its CATEGORY text although the description lacks it',
    seed: [
      { description: 'QA-NoCatWord', amount: '5.55', category: 'Subscriptions', date: '2026-03-04' },
      { description: 'QA-OtherCat', amount: '6.66', category: 'Food', date: '2026-03-04' },
    ],
    query: 'subscriptions',
    expectVisible: ['QA-NoCatWord'],
    expectHidden: ['QA-OtherCat'],
    // Seeded Subscriptions rows exist, so only visibility is asserted (no exact total).
    exactCount: -1,
    exactTotal: -1,
  },
];

/** Equal sort keys keep a deterministic (stable) order. */
export interface SortTieScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  /** Search used to isolate the rows. */
  query: string;
  column: 'Amount' | 'Date';
  clicks: 1 | 2;
  /** Expected description order after filtering by `query`. */
  expectedOrder: string[];
}

export const SORT_TIE_SCENARIOS: SortTieScenario[] = [
  {
    id: 'sort-amount-tie-newest-first',
    purpose: 'equal amounts keep the default date-desc order (stable sort) under amount desc',
    seed: [
      { description: 'QA-Tie Old', amount: '50.00', category: 'Food', date: '2026-03-02' },
      { description: 'QA-Tie New', amount: '50.00', category: 'Food', date: '2026-03-25' },
      { description: 'QA-Tie Big', amount: '75.00', category: 'Food', date: '2026-03-10' },
    ],
    query: 'QA-Tie',
    column: 'Amount',
    clicks: 1,
    expectedOrder: ['QA-Tie Big', 'QA-Tie New', 'QA-Tie Old'],
  },
  {
    id: 'sort-date-same-day-added-rows',
    purpose: 'two rows on the same day both remain listed (no de-duplication by date)',
    seed: [
      { description: 'QA-Same A', amount: '1.00', category: 'Food', date: '2026-03-18' },
      { description: 'QA-Same B', amount: '2.00', category: 'Food', date: '2026-03-18' },
    ],
    query: 'QA-Same',
    column: 'Date',
    clicks: 2,
    // ADD_TRANSACTION prepends, then a stable date sort keeps the later-added row first
    // for equal dates (both asc and desc). Insertion order: A then B.
    expectedOrder: ['QA-Same B', 'QA-Same A'],
  },
];

/** Month boundary: adjacent-day rows land in different months, totals stay separated. */
export interface MonthBoundaryScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  /** month -> descriptions that must be visible there (search "QA-Edge"). */
  visible: Record<Month, string[]>;
  /** month -> exact footer total for search "QA-Edge". */
  totals: Record<Month, number>;
}

export const MONTH_BOUNDARY_SCENARIO: MonthBoundaryScenario = {
  id: 'month-boundary-adjacent-days',
  purpose: 'Jan 31 / Feb 1 and Feb 28 / Mar 1 rows split correctly; footer totals do not leak',
  seed: [
    { description: 'QA-Edge Jan31', amount: '11.11', category: 'Food', date: '2026-01-31' },
    { description: 'QA-Edge Feb01', amount: '22.22', category: 'Food', date: '2026-02-01' },
    { description: 'QA-Edge Feb28', amount: '33.33', category: 'Food', date: '2026-02-28' },
    { description: 'QA-Edge Mar01', amount: '44.44', category: 'Food', date: '2026-03-01' },
  ],
  visible: {
    Jan: ['QA-Edge Jan31'],
    Feb: ['QA-Edge Feb01', 'QA-Edge Feb28'],
    Mar: ['QA-Edge Mar01'],
  },
  totals: { Jan: 11.11, Feb: 55.55, Mar: 44.44 },
};

/** Category filter over every category: only the added row of the chosen category may show. */
export const ALL_CATEGORIES_FILTER_SCENARIO = {
  id: 'cat-filter-every-category',
  purpose: 'each of the 8 categories isolates exactly its own added row (search "QA-Cat")',
  seed: [
    { description: 'QA-Cat Housing', amount: '1.01', category: 'Housing', date: '2026-03-03' },
    { description: 'QA-Cat Food', amount: '1.02', category: 'Food', date: '2026-03-03' },
    { description: 'QA-Cat Transport', amount: '1.03', category: 'Transport', date: '2026-03-03' },
    { description: 'QA-Cat Entertainment', amount: '1.04', category: 'Entertainment', date: '2026-03-03' },
    { description: 'QA-Cat Health', amount: '1.05', category: 'Health', date: '2026-03-03' },
    { description: 'QA-Cat Utilities', amount: '1.06', category: 'Utilities', date: '2026-03-03' },
    { description: 'QA-Cat Shopping', amount: '1.07', category: 'Shopping', date: '2026-03-03' },
    { description: 'QA-Cat Subscriptions', amount: '1.08', category: 'Subscriptions', date: '2026-03-03' },
  ] as ExpenseInput[],
  query: 'QA-Cat',
  /** With search "QA-Cat" + category X, count is 1 and total is that row's amount. */
  expectedByCategory: {
    Housing: 1.01, Food: 1.02, Transport: 1.03, Entertainment: 1.04,
    Health: 1.05, Utilities: 1.06, Shopping: 1.07, Subscriptions: 1.08,
  } as Record<string, number>,
  /** Search "QA-Cat" with category All: 8 rows, total 8.36 (float-safe via toFixed). */
  allCount: 8,
  allTotal: 8.36,
};
