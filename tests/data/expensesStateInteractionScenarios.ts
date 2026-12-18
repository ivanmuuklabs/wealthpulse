/**
 * Datasets for Expenses behaviours NOT in expensesScenarios.ts or
 * expensesFilterSortScenarios.ts: sort-column switching, category sort,
 * search by category name / partial date, filter persistence across months,
 * and adding a row while a filter is active.
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading ExpensesTab in src/App.jsx (main):
 *  - toggleSort: same column flips direction; a DIFFERENT column resets to "desc"
 *  - search / category filter live in component state and are NOT reset by the
 *    month buttons (selectedMonth lives in app state, filters do not)
 *  - ADD_TRANSACTION always posts; the new row is shown only if it passes the
 *    active category filter, search and selected month
 *  - search is a raw, untrimmed, case-insensitive "includes" on description,
 *    category or date
 *
 * Seeded rows are random, so assertions about visibility use unique "QA-" rows;
 * exact counts/totals are given only when the query is unique to added rows.
 */
import type { ExpenseInput } from './expensesScenarios';
import { FILTER_SEED } from './expensesFilterSortScenarios';

/** Re-exported so specs can seed with one import. March 2026: Alpha 03-05, Gamma 03-12, Beta 03-20. */
export { FILTER_SEED };

export interface SortSwitchScenario {
  id: string;
  purpose: string;
  /** Header clicks in order. Start state: Date desc (default). */
  clicks: Array<'Date' | 'Category' | 'Amount'>;
  /** Order of FILTER_SEED rows after filtering by search "QA-". Omit rows whose order is a tie. */
  expectedOrder?: string[];
  /** Row that must be first when the order of the others is a tie. */
  expectedFirst?: string;
  /** Row that must be last when the order of the others is a tie. */
  expectedLast?: string;
}

export const SORT_SWITCH_SCENARIOS: SortSwitchScenario[] = [
  { id: 'sw-amount-then-date', purpose: 'switching column resets direction to desc (Amount asc state must not leak into Date)', clicks: ['Amount', 'Amount', 'Date'], expectedOrder: ['QA-Beta', 'QA-Gamma', 'QA-Alpha'] },
  { id: 'sw-amount-then-category', purpose: 'switching to Category starts desc: Shopping row first', clicks: ['Amount', 'Category'], expectedFirst: 'QA-Beta' },
  { id: 'sw-category-asc', purpose: 'category ascending after two clicks: Food rows (tie, unasserted) before Shopping', clicks: ['Category', 'Category'], expectedLast: 'QA-Beta' },
  { id: 'sw-three-amount-clicks', purpose: 'third click on same column toggles back to desc', clicks: ['Amount', 'Amount', 'Amount'], expectedOrder: ['QA-Beta', 'QA-Gamma', 'QA-Alpha'] },
];

export interface SearchVariantScenario {
  id: string;
  purpose: string;
  query: string;
  category?: 'All' | 'Food' | 'Shopping' | 'Housing';
  expectVisible: string[];
  expectHidden: string[];
  /** Exact count only when the query cannot match seeded rows. */
  exactCount?: number;
  note?: string;
}

export const SEARCH_VARIANT_SCENARIOS: SearchVariantScenario[] = [
  { id: 'srch-category-name', purpose: 'search matches the category text, not only the description', query: 'shopping', expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'] },
  { id: 'srch-category-upper', purpose: 'upper-case category search is case-insensitive', query: 'FOOD', expectVisible: ['QA-Alpha', 'QA-Gamma'], expectHidden: ['QA-Beta'] },
  { id: 'srch-partial-date', purpose: 'partial date text "2026-03-1" matches 2026-03-12 only among seed rows', query: '2026-03-1', expectVisible: ['QA-Gamma'], expectHidden: ['QA-Alpha', 'QA-Beta'], note: 'Seeded rows dated 2026-03-10..19 also match; assert on QA rows only.' },
  { id: 'srch-trailing-space', purpose: 'search is not trimmed: trailing space prevents a match (characterization)', query: 'QA-Alpha ', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0, note: 'Characterizes current behaviour; desired trimming policy is unconfirmed.' },
  { id: 'srch-category-empty', purpose: 'category with no QA rows + QA- search shows the empty state', query: 'QA-', category: 'Housing', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0 },
];

export interface FilterPersistenceScenario {
  id: string;
  purpose: string;
  /** Extra row added (dated in another month) on top of FILTER_SEED. */
  extra: ExpenseInput;
  filter: { category: 'Shopping'; query: string };
  /** After switching month, with the filter still applied. */
  otherMonth: 'Feb';
  expectVisibleInOtherMonth: string[];
  expectHiddenInOtherMonth: string[];
  exactCountInOtherMonth: number;
  exactTotalInOtherMonth: number;
  /** Back in March the same filter must still show only the Shopping QA row. */
  expectVisibleBackInMarch: string[];
  expectHiddenBackInMarch: string[];
}

export const FILTER_PERSISTENCE_SCENARIO: FilterPersistenceScenario = {
  id: 'persist-filter-across-month',
  purpose: 'category + search stay applied when switching month (filters are local state, not reset)',
  extra: { description: 'QA-FebShop', amount: '40.00', category: 'Shopping', date: '2026-02-10' },
  filter: { category: 'Shopping', query: 'QA-' },
  otherMonth: 'Feb',
  expectVisibleInOtherMonth: ['QA-FebShop'],
  expectHiddenInOtherMonth: ['QA-Beta', 'QA-Alpha', 'QA-Gamma'],
  exactCountInOtherMonth: 1,
  exactTotalInOtherMonth: 40,
  expectVisibleBackInMarch: ['QA-Beta'],
  expectHiddenBackInMarch: ['QA-FebShop', 'QA-Alpha', 'QA-Gamma'],
};

export interface AddUnderFilterScenario {
  id: string;
  purpose: string;
  /** Filter applied BEFORE adding. */
  filter: { category: 'Food'; query: string };
  add: ExpenseInput;
  /** Visible immediately under the active filter? */
  visibleImmediately: boolean;
  /** Visible after resetting category to All (search kept). */
  visibleAfterAll: boolean;
  /** Counts of rows matching the QA- search under the filter, before/after the add. */
  countBefore: number;
  countAfter: number;
}

/** Start from FILTER_SEED with filter Food + search "QA-" (Alpha, Gamma => 2 rows). */
export const ADD_UNDER_FILTER_SCENARIOS: AddUnderFilterScenario[] = [
  { id: 'add-nonmatching-category', purpose: 'a Shopping row added under the Food filter is booked but hidden until All is chosen', filter: { category: 'Food', query: 'QA-' }, add: { description: 'QA-NewShop', amount: '20.00', category: 'Shopping', date: '2026-03-15' }, visibleImmediately: false, visibleAfterAll: true, countBefore: 2, countAfter: 2 },
  { id: 'add-matching-category', purpose: 'a Food row added under the Food filter appears immediately and raises count/total', filter: { category: 'Food', query: 'QA-' }, add: { description: 'QA-NewFood', amount: '5.25', category: 'Food', date: '2026-03-15' }, visibleImmediately: true, visibleAfterAll: true, countBefore: 2, countAfter: 3 },
  { id: 'add-not-matching-search', purpose: 'a row whose text lacks the active search token is hidden', filter: { category: 'Food', query: 'QA-' }, add: { description: 'NoToken', amount: '5.00', category: 'Food', date: '2026-03-15' }, visibleImmediately: false, visibleAfterAll: false, countBefore: 2, countAfter: 2 },
];
