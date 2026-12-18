/**
 * Datasets for Expenses negative/edge scenarios NOT yet present in
 * expensesScenarios.ts, expensesFilterSortScenarios.ts or expensesStateEdgeScenarios.ts
 * (generated after PR #125).
 *
 * Data only: no spec consumes this file. Not executed. Expectations follow the
 * documented ExpensesTab behaviour in the existing dataset headers (src/App.jsx, unverified here):
 *  - search = case-insensitive substring of description OR category OR date text, NOT trimmed
 *  - category filter is exact and ANDed with search
 *  - rows are scoped to the selected month; filters are component state
 *  - amount text is NOT a search field (assumption derived from the three fields above)
 *
 * Use with FILTER_SEED (expensesFilterSortScenarios.ts):
 *   QA-Alpha 10.00 Food 2026-03-05 | QA-Beta 250.50 Shopping 2026-03-20 | QA-Gamma 99.99 Food 2026-03-12
 * Seeded rows are random, so only QA rows are asserted and queries are chosen so that
 * exactCount is set only when the query cannot match a seeded row.
 */
import type { ExpenseInput } from './expensesScenarios';

export interface NegativeSearchScenario {
  id: string;
  purpose: string;
  query: string;
  /** Category filter applied together with the query ('All' = none) */
  category: 'All' | 'Food' | 'Shopping' | 'Housing';
  expectVisible: string[];
  expectHidden: string[];
  /** Only set when the query cannot match any seeded row */
  exactCount?: number;
  /** Set when the expectation relies on an unverified assumption */
  note?: string;
}

const ALL_QA = ['QA-Alpha', 'QA-Beta', 'QA-Gamma'];

export const NEGATIVE_SEARCH_SCENARIOS: NegativeSearchScenario[] = [
  { id: 'neg-trailing-space', purpose: 'trailing space is not trimmed: "QA-Alpha " matches nothing', query: 'QA-Alpha ', category: 'All', expectVisible: [], expectHidden: ALL_QA, exactCount: 0 },
  { id: 'neg-amount-text', purpose: 'amount text is not searchable: "250.50" matches no QA row', query: '250.50', category: 'All', expectVisible: [], expectHidden: ALL_QA, exactCount: 0, note: 'Assumes amount is not a search field; seeded amounts could match, so only QA rows are asserted when exactCount is not trusted.' },
  { id: 'neg-sql-like-wildcard', purpose: 'SQL wildcard "%" is literal text', query: 'QA-%', category: 'All', expectVisible: [], expectHidden: ALL_QA, exactCount: 0 },
  { id: 'neg-glob-wildcard', purpose: 'glob "*" is literal text', query: 'QA-*', category: 'All', expectVisible: [], expectHidden: ALL_QA, exactCount: 0 },
  { id: 'neg-html-query', purpose: 'markup typed into search is matched as text, not rendered', query: '<b>QA-Alpha</b>', category: 'All', expectVisible: [], expectHidden: ALL_QA, exactCount: 0 },
  { id: 'neg-whitespace-only', purpose: 'a single space is a substring query: it must not crash and any QA row with a space in its description/category/date may match', query: ' ', category: 'All', expectVisible: [], expectHidden: [], note: 'Characterization only: QA seed descriptions contain no spaces, so QA rows are expected hidden; assert no error screen.' },
  { id: 'neg-category-text-wrong-filter', purpose: 'search "shopping" with category filter Food: category text matches Beta but the filter excludes it', query: 'shopping', category: 'Food', expectVisible: [], expectHidden: ALL_QA },
  { id: 'neg-filter-without-rows', purpose: 'Housing filter with search "QA-": no QA row is Housing', query: 'QA-', category: 'Housing', expectVisible: [], expectHidden: ALL_QA, exactCount: 0 },
  { id: 'neg-wrong-month-date-text', purpose: 'a February date text matches no March QA row', query: '2026-02-', category: 'All', expectVisible: [], expectHidden: ALL_QA, note: 'Seeded February rows are not in March, so March exactCount is expected 0 but unverified.' },
  { id: 'neg-partial-category-prefix-reversed', purpose: 'text that is not a substring of any QA field ("doof" is not in "Food") matches nothing', query: 'doof', category: 'All', expectVisible: [], expectHidden: ALL_QA, exactCount: 0 },
];

/** Positive control rows for the filter+sort combination with a non-matching category. */
export interface FilterSortNegativeScenario {
  id: string;
  purpose: string;
  category: 'Food' | 'Shopping' | 'Housing';
  query: string;
  sort: { column: 'Amount' | 'Date' | 'Category'; clicks: 1 | 2 };
  /** Full order of the QA rows left after filtering */
  expectedOrder: string[];
}

export const FILTER_SORT_NEGATIVE_SCENARIOS: FilterSortNegativeScenario[] = [
  { id: 'fs-food-amount-asc', purpose: 'sorting does not bring back rows excluded by the category filter', category: 'Food', query: 'QA-', sort: { column: 'Amount', clicks: 2 }, expectedOrder: ['QA-Alpha', 'QA-Gamma'] },
  { id: 'fs-food-amount-desc', purpose: 'descending order within the filtered subset only', category: 'Food', query: 'QA-', sort: { column: 'Amount', clicks: 1 }, expectedOrder: ['QA-Gamma', 'QA-Alpha'] },
  { id: 'fs-housing-sort-empty', purpose: 'sorting an empty filtered result keeps the empty state', category: 'Housing', query: 'QA-', sort: { column: 'Amount', clicks: 1 }, expectedOrder: [] },
];

/** Filters survive a month switch: rows of the other month stay hidden when they do not match. */
export const FILTER_MONTH_NEGATIVE_SCENARIO = {
  id: 'persist-filter-hides-nonmatching-other-month',
  purpose: 'Shopping filter stays set after switching to Jan; a Food row added in Jan is hidden',
  category: 'Shopping' as const,
  query: 'QA-',
  switchTo: 'Jan' as const,
  addedInSwitchedMonth: { description: 'QA-JanFood', amount: '12.00', category: 'Food', date: '2026-01-08' } as ExpenseInput,
  expectHidden: ['QA-JanFood'],
  expectFiltersStillSet: { category: 'Shopping', query: 'QA-' },
};

/** Out-of-range dates: rows are accepted (per expensesScenarios.ts) but never listed in any month, even with a matching search. */
export const OUT_OF_RANGE_SEARCH_SCENARIO = {
  id: 'out-of-range-not-listed-with-search',
  purpose: 'a row dated outside Jan-Mar 2026 is not listed in any month even when the search matches it',
  input: { description: 'QA-OutOfRange', amount: '5.00', category: 'Food', date: '2026-04-01' } as ExpenseInput,
  search: 'QA-OutOfRange',
  months: ['Jan', 'Feb', 'Mar'] as const,
  expectedCountPerMonth: 0,
};
