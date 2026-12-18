/**
 * Datasets for Expenses critical scenarios NOT present in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesStateInteractionScenarios.ts:
 *  - search is a literal "includes" on description / category / date, NOT on amount
 *    and NOT a regex (special characters must not throw or match everything)
 *  - a row added in another month must not change the selected month's baseline
 *    count/total
 *  - a row added while a sort is active lands in the sorted position
 *  - clearing the search after adding under a filter restores the full list
 *
 * Data only: no spec consumes this file. Not executed. Expectations are derived from
 * reading the existing datasets (which cite ExpensesTab in src/App.jsx) and the
 * ExpensesPage page object; behaviours marked `unverified` need confirmation
 * against the running app before being asserted.
 *
 * Seeded rows are random, so assertions use unique "QA-" rows (see FILTER_SEED).
 */
import type { ExpenseInput } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';
import { FILTER_SEED } from './expensesFilterSortScenarios';

export { FILTER_SEED, BASELINE };

/** Search literalness. Start from FILTER_SEED (March). */
export interface LiteralSearchScenario {
  id: string;
  purpose: string;
  query: string;
  /** QA rows that must be visible / hidden after typing the query. */
  expectVisible: string[];
  expectHidden: string[];
  unverified?: boolean;
  note?: string;
}

export const LITERAL_SEARCH_SCENARIOS: LiteralSearchScenario[] = [
  { id: 'lit-amount-not-searchable', purpose: 'amount text is not searched: "250.50" must not match QA-Beta (characterization)', query: '250.50', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], note: 'Seed rows are random; assert on QA rows only.' },
  { id: 'lit-regex-dot-star', purpose: 'regex metacharacters are literal: ".*" must not match every row', query: '.*', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'] },
  { id: 'lit-regex-bracket', purpose: 'unbalanced bracket "[" must not break the page', query: '[', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'] },
  { id: 'lit-paren', purpose: 'unbalanced parenthesis "(" must not break the page', query: '(', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'] },
  { id: 'lit-leading-space', purpose: 'leading space is not trimmed: " QA-Alpha" matches nothing (characterization)', query: ' QA-Alpha', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], note: 'Trimming policy unconfirmed.' },
  { id: 'lit-html-query', purpose: 'markup typed into search is treated as text', query: '<script>alert(1)</script>', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'] },
  { id: 'lit-category-partial', purpose: 'partial category text "hopp" matches Shopping rows only', query: 'hopp', expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'] },
];

/** Adding a row in another month must leave the selected month's baseline untouched. */
export interface CrossMonthTotalScenario {
  id: string;
  purpose: string;
  add: ExpenseInput;
  /** Month the row belongs to. */
  rowMonth: 'Jan' | 'Feb';
  /** Month inspected; unseeded filters so baseline applies. */
  inspectedMonth: 'Mar';
  expectedCount: number;
  expectedTotal: number;
  /** Month where the row does count. */
  expectedCountInRowMonth: number;
  expectedTotalInRowMonth: number;
}

export const CROSS_MONTH_TOTAL_SCENARIOS: CrossMonthTotalScenario[] = [
  { id: 'xm-jan-row-leaves-mar', purpose: 'a Jan row must not alter March count/total ($1,382.00, 15 lines)', add: { description: 'QA-JanTotal', amount: '75.25', category: 'Food', date: '2026-01-10' }, rowMonth: 'Jan', inspectedMonth: 'Mar', expectedCount: BASELINE.count, expectedTotal: BASELINE.total, expectedCountInRowMonth: BASELINE.count + 1, expectedTotalInRowMonth: BASELINE.total + 75.25 },
  { id: 'xm-feb-row-leaves-mar', purpose: 'a Feb row must not alter March count/total', add: { description: 'QA-FebTotal', amount: '0.01', category: 'Housing', date: '2026-02-28' }, rowMonth: 'Feb', inspectedMonth: 'Mar', expectedCount: BASELINE.count, expectedTotal: BASELINE.total, expectedCountInRowMonth: BASELINE.count + 1, expectedTotalInRowMonth: BASELINE.total + 0.01 },
];

/** Row added while a sort is active (start: FILTER_SEED, search "QA-"). */
export interface SortThenAddScenario {
  id: string;
  purpose: string;
  clicks: Array<'Date' | 'Category' | 'Amount'>;
  add: ExpenseInput;
  /** QA rows in expected display order after the add (search "QA-"). */
  expectedOrder: string[];
  unverified?: boolean;
  note?: string;
}

export const SORT_THEN_ADD_SCENARIOS: SortThenAddScenario[] = [
  // Amount desc: Beta 250.50, Gamma 99.99, Alpha 10.00; 50.00 lands between Gamma and Alpha
  { id: 'sta-amount-desc-middle', purpose: 'new 50.00 row lands between Gamma and Alpha under Amount desc', clicks: ['Amount'], add: { description: 'QA-Mid', amount: '50.00', category: 'Food', date: '2026-03-15' }, expectedOrder: ['QA-Beta', 'QA-Gamma', 'QA-Mid', 'QA-Alpha'] },
  // Date desc (default): Beta 03-20, Gamma 03-12, Alpha 03-05; 03-31 goes first
  { id: 'sta-date-desc-newest', purpose: 'newest-dated row is first under default Date desc', clicks: [], add: { description: 'QA-Newest', amount: '1.00', category: 'Food', date: '2026-03-31' }, expectedOrder: ['QA-Newest', 'QA-Beta', 'QA-Gamma', 'QA-Alpha'] },
  // Date asc after one click on Date: Alpha, Gamma, Beta; 03-01 goes first
  { id: 'sta-date-asc-oldest', purpose: 'oldest-dated row is first under Date asc', clicks: ['Date'], add: { description: 'QA-Oldest', amount: '1.00', category: 'Food', date: '2026-03-01' }, expectedOrder: ['QA-Oldest', 'QA-Alpha', 'QA-Gamma', 'QA-Beta'] },
];

/** Under Food + "QA-" (Alpha, Gamma), clearing the search shows non-QA Food rows again. */
export interface ClearSearchAfterAddScenario {
  id: string;
  purpose: string;
  filter: { category: 'Food'; query: string };
  add: ExpenseInput;
  /** After clearing the search (category kept) the QA rows must show. */
  expectVisibleAfterClear: string[];
  expectHiddenAfterClear: string[];
  note?: string;
}

export const CLEAR_SEARCH_AFTER_ADD_SCENARIO: ClearSearchAfterAddScenario = {
  id: 'clear-search-after-hidden-add',
  purpose: 'a row hidden by the search token appears once the search is cleared, while the Food filter stays',
  filter: { category: 'Food', query: 'QA-' },
  add: { description: 'NoToken-Food', amount: '5.00', category: 'Food', date: '2026-03-15' },
  expectVisibleAfterClear: ['QA-Alpha', 'QA-Gamma', 'NoToken-Food'],
  expectHiddenAfterClear: ['QA-Beta'],
  note: 'Shopping row QA-Beta stays hidden because the category filter is kept.',
};

/** Date-field edge cases for the add form. All unverified: behaviour not read from source. */
export const DATE_EDGE_SCENARIOS: Array<{ id: string; purpose: string; input: ExpenseInput; unverified: true; note: string }> = [
  { id: 'date-leap-2028', purpose: 'leap day in a year outside the seeded range is accepted and shown in no month', input: { description: 'QA-Leap', amount: '10', date: '2028-02-29' }, unverified: true, note: 'Expected visibleIn: null (like per-after-range); confirm in the app.' },
  { id: 'date-cleared', purpose: 'clearing the date input before Save: posting or rejecting is undocumented', input: { description: 'QA-NoDate', amount: '10', date: '' }, unverified: true, note: 'Page object skips fill when date is empty; needs an explicit clear step and a confirmed policy.' },
];
