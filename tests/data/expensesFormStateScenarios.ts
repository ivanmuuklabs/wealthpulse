/**
 * Datasets for Expenses scenarios NOT in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesSearchEdgeScenarios.ts:
 * add-form state, filter reset on tab navigation, whitespace-only search,
 * search scoped to the selected month, add under an active filter, sort tie
 * order for equal dates, category sort, Dashboard consistency and odd inputs.
 *
 * Data only: no spec consumes this file. Not executed. Expectations are derived
 * from reading ExpensesTab, reducer and DashboardTab in src/App.jsx (main):
 *  - `fDate` is useState initialised ONCE from selectedMonth when ExpensesTab mounts
 *    (`2026-MM-15`); switching month inside the tab does not update it.
 *  - handleAdd only checks `!fDesc || !fAmt`; it clears description/amount and closes
 *    the form, but keeps fDate and fCat. The date is not validated.
 *  - search/catFilter/sort are ExpensesTab state: they reset when another tab is opened
 *    (the component unmounts); selectedMonth lives in the reducer and survives.
 *  - search is `if (search)`: a single space is truthy and is matched as a substring.
 *  - rows are scoped to the selected month before search, so a date query for another
 *    month finds nothing.
 *  - ADD_TRANSACTION prepends then sorts (stable): among equal dates the newest-added
 *    row comes first; Array.sort keeps incoming order for equal keys.
 *  - Dashboard shows Total Spent, Transactions count and 8 most recent rows of the month.
 *
 * Baseline figures assume Math.random stubbed to 0 (tests/helpers/expensesSetup.ts):
 * 15 rows / $1,382.00 per month. Seeded rows are otherwise random, so assert on the
 * "QA-" rows. Entries with a `note` are unverified in a browser.
 */
import type { ExpenseInput } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/** Add-form default date is fixed when the Expenses tab mounts. */
export interface FormDefaultDateScenario {
  id: string;
  purpose: string;
  /** Month selected (e.g. on the Dashboard) BEFORE opening the Expenses tab. */
  monthOnTabOpen: Month;
  /** Month clicked inside the Expenses tab before opening the form (optional). */
  switchToMonth?: Month;
  /** Expected value of the date input when the form opens. */
  expectedFormDate: string;
  /** Row added WITHOUT touching the date input. */
  input: { description: string; amount: string; category: 'Food' };
  /** Month in which the row is expected to be listed. */
  visibleIn: Month;
  hiddenIn: Month[];
  note?: string;
}

export const FORM_DEFAULT_DATE_SCENARIOS: FormDefaultDateScenario[] = [
  { id: 'form-date-follows-month-on-open', purpose: 'opening Expenses with Jan selected defaults the form date to 2026-01-15', monthOnTabOpen: 'Jan', expectedFormDate: '2026-01-15', input: { description: 'QA-DefJan', amount: '11.00', category: 'Food' }, visibleIn: 'Jan', hiddenIn: ['Feb', 'Mar'] },
  { id: 'form-date-stale-after-switch', purpose: 'switching Mar->Feb inside the tab does NOT update the form date: the row lands in Mar, not the viewed month', monthOnTabOpen: 'Mar', switchToMonth: 'Feb', expectedFormDate: '2026-03-15', input: { description: 'QA-StaleDate', amount: '12.00', category: 'Food' }, visibleIn: 'Mar', hiddenIn: ['Feb', 'Jan'], note: 'Characterization of current behaviour (useState initialiser); desired policy (follow the viewed month) unconfirmed.' },
  { id: 'form-date-stale-from-jan', purpose: 'same stale-date effect starting from Jan and switching to Feb', monthOnTabOpen: 'Jan', switchToMonth: 'Feb', expectedFormDate: '2026-01-15', input: { description: 'QA-StaleJan', amount: '13.00', category: 'Food' }, visibleIn: 'Jan', hiddenIn: ['Feb', 'Mar'], note: 'Characterization of current behaviour.' },
];

/** Form keeps date and category after a successful add; clears description and amount. */
export const FORM_RETENTION_SCENARIO = {
  id: 'form-retention-after-save',
  first: { description: 'QA-Retain', amount: '21.00', category: 'Health', date: '2026-03-02' } as ExpenseInput,
  /** After Save the form closes; reopening it shows: */
  expectedAfterReopen: { date: '2026-03-02', category: 'Health', description: '', amount: '' },
  note: 'Derived from handleAdd (only description/amount are reset); unverified in a browser.',
};

/** Filters live in ExpensesTab state: they reset after visiting another tab; the month does not. */
export interface TabResetScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  category: 'Food' | 'Health';
  query: string;
  month: Month;
  /** Tab opened and left again via the sidebar. */
  detourTab: 'Budgets' | 'Charts' | 'Settings';
  expectCategoryAfterReturn: 'All Categories';
  expectQueryAfterReturn: '';
  expectMonthAfterReturn: Month;
  /** Seeded QA row must be visible again after the reset. */
  expectVisibleAfterReturn: string[];
  note: string;
}

export const TAB_RESET_SCENARIOS: TabResetScenario[] = [
  { id: 'tab-reset-filters-after-budgets', purpose: 'Health filter + query reset when leaving to Budgets and coming back; Feb month persists', seed: [{ description: 'QA-TabFood', amount: '8.00', category: 'Food', date: '2026-02-09' }], category: 'Health', query: 'zzz-none', month: 'Feb', detourTab: 'Budgets', expectCategoryAfterReturn: 'All Categories', expectQueryAfterReturn: '', expectMonthAfterReturn: 'Feb', expectVisibleAfterReturn: ['QA-TabFood'], note: 'Unverified in a browser: inferred from ExpensesTab unmounting on tab switch.' },
  { id: 'tab-reset-filters-after-charts', purpose: 'same reset after a round-trip through the Charts tab', seed: [{ description: 'QA-TabFood2', amount: '9.00', category: 'Food', date: '2026-03-09' }], category: 'Health', query: 'QA-', month: 'Mar', detourTab: 'Charts', expectCategoryAfterReturn: 'All Categories', expectQueryAfterReturn: '', expectMonthAfterReturn: 'Mar', expectVisibleAfterReturn: ['QA-TabFood2'], note: 'Unverified in a browser.' },
];

/** Search edge cases that depend on the query only. */
export interface SearchScopeScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  month: Month;
  category?: 'All' | 'Food' | 'Housing';
  query: string;
  expectVisible: string[];
  expectHidden: string[];
  note?: string;
}

const SCOPE_SEED: ExpenseInput[] = [
  { description: 'QA-Spaced Name', amount: '14.00', category: 'Food', date: '2026-03-10' },
  { description: 'QA-Unspaced', amount: '15.00', category: 'Food', date: '2026-03-11' },
  { description: 'QA-FebRow', amount: '16.00', category: 'Food', date: '2026-02-10' },
];

export const SEARCH_SCOPE_SCENARIOS: SearchScopeScenario[] = [
  { id: 'scope-single-space', purpose: 'a lone space is a real query (truthy): matches only descriptions containing a space', seed: SCOPE_SEED, month: 'Mar', query: ' ', expectVisible: ['QA-Spaced Name'], expectHidden: ['QA-Unspaced'], note: 'Seeded descriptions with spaces (e.g. "Rent payment") also match; assert on QA rows only.' },
  { id: 'scope-other-month-date', purpose: 'a date query for another month finds nothing: rows are month-scoped before search', seed: SCOPE_SEED, month: 'Mar', query: '2026-02-10', expectVisible: [], expectHidden: ['QA-FebRow', 'QA-Spaced Name', 'QA-Unspaced'] },
  { id: 'scope-same-query-in-feb', purpose: 'the same date query in Feb shows the Feb row', seed: SCOPE_SEED, month: 'Feb', query: '2026-02-10', expectVisible: ['QA-FebRow'], expectHidden: ['QA-Spaced Name', 'QA-Unspaced'], note: 'Seeded Feb rows dated 2026-02-10 may also match; assert on QA rows only.' },
  { id: 'scope-empty-after-clear', purpose: 'clearing the query restores the month list (empty string is falsy)', seed: SCOPE_SEED, month: 'Mar', query: '', expectVisible: ['QA-Spaced Name', 'QA-Unspaced'], expectHidden: ['QA-FebRow'] },
];

/** Adding a row that does not match the active filter: hidden, footer unchanged. */
export const ADD_UNDER_FILTER_SCENARIO = {
  id: 'add-under-active-filter',
  purpose: 'Housing filter + "QA-" query active; a new Food row is booked but stays hidden, footer stays at 0',
  month: 'Mar' as Month,
  category: 'Housing',
  query: 'QA-',
  add: { description: 'QA-HiddenAdd', amount: '30.00', category: 'Food', date: '2026-03-14' } as ExpenseInput,
  expectVisible: [] as string[],
  expectHidden: ['QA-HiddenAdd'],
  expectCountAfterAdd: 0,
  expectTotalAfterAdd: 0,
  /** After switching the filter to "All Categories" the row appears. */
  expectVisibleAfterClearFilter: ['QA-HiddenAdd'],
};

/** Order of rows that tie on date or category. */
export interface TieOrderScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[]; // added in this order
  search: string;
  column: 'Date' | 'Category';
  clicks: 0 | 1 | 2;
  expectedOrder: string[];
  note?: string;
}

const DATE_TIE_SEED: ExpenseInput[] = [
  { description: 'QA-TieFirst', amount: '5.00', category: 'Food', date: '2026-03-25' },
  { description: 'QA-TieSecond', amount: '6.00', category: 'Food', date: '2026-03-25' },
  { description: 'QA-TieLater', amount: '7.00', category: 'Food', date: '2026-03-26' },
];

const CATEGORY_SEED: ExpenseInput[] = [
  { description: 'QA-Cat Food', amount: '5.00', category: 'Food', date: '2026-03-05' },
  { description: 'QA-Cat Health', amount: '6.00', category: 'Health', date: '2026-03-06' },
  { description: 'QA-Cat Transport', amount: '7.00', category: 'Transport', date: '2026-03-07' },
];

export const TIE_ORDER_SCENARIOS: TieOrderScenario[] = [
  { id: 'tie-date-default-newest-added-first', purpose: 'default date-desc: later date first; equal dates keep newest-added first', seed: DATE_TIE_SEED, search: 'QA-Tie', column: 'Date', clicks: 0, expectedOrder: ['QA-TieLater', 'QA-TieSecond', 'QA-TieFirst'], note: 'Relies on stable sort and ADD_TRANSACTION prepending; unverified in a browser.' },
  { id: 'tie-date-asc-keeps-incoming-order', purpose: 'date-asc: earlier dates first; the equal-date pair keeps its incoming (newest-added first) order', seed: DATE_TIE_SEED, search: 'QA-Tie', column: 'Date', clicks: 1, expectedOrder: ['QA-TieSecond', 'QA-TieFirst', 'QA-TieLater'], note: 'Equal keys return 0 in the comparator, so order is not reversed; unverified in a browser.' },
  { id: 'cat-sort-desc', purpose: 'category desc (first click): Transport, Health, Food', seed: CATEGORY_SEED, search: 'QA-Cat', column: 'Category', clicks: 1, expectedOrder: ['QA-Cat Transport', 'QA-Cat Health', 'QA-Cat Food'] },
  { id: 'cat-sort-asc', purpose: 'category asc (second click): Food, Health, Transport', seed: CATEGORY_SEED, search: 'QA-Cat', column: 'Category', clicks: 2, expectedOrder: ['QA-Cat Food', 'QA-Cat Health', 'QA-Cat Transport'] },
];

/** A row added in Expenses must be reflected on the Dashboard (same state). */
export const DASHBOARD_CONSISTENCY_SCENARIO = {
  id: 'dash-reflects-new-expense',
  month: 'Mar' as Month,
  add: { description: 'QA-DashRow', amount: '100.00', category: 'Food', date: '2026-03-31' } as ExpenseInput,
  expectedTotalSpent: BASELINE.total + 100, // "Total Spent" KPI: $1,482.00
  expectedTransactions: BASELINE.count + 1, // "Transactions" KPI: 16
  /** 2026-03-31 is the latest possible March date, so it is first in "Recent Transactions". */
  expectedFirstRecent: 'QA-DashRow',
  note: 'Baseline holds only with Math.random stubbed to 0; first-recent assumes no seeded row is dated 2026-03-31 ahead of it on a tie (ties keep newest-added first).',
};

/** Odd but accepted form input (handleAdd validates only empty description/amount). */
export interface OddInputScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** How the date input is filled; '' clears it. */
  postedToday: boolean;
  visibleIn: Month | null;
  expectedAmountText?: string;
  note: string;
}

export const ODD_INPUT_SCENARIOS: OddInputScenario[] = [
  { id: 'odd-cleared-date', purpose: 'cleared date input: handleAdd does not validate date, row is booked with an empty date and shown in no month', input: { description: 'QA-NoDateRow', amount: '10', date: '' }, postedToday: true, visibleIn: null, note: 'Gap: no date validation (desired policy assumed: reject). Unverified in a browser.' },
  { id: 'odd-exponent-amount', purpose: 'number input accepts "1e2"; parseFloat yields 100, shown as -$100.00', input: { description: 'QA-Exp', amount: '1e2' }, postedToday: true, visibleIn: 'Mar', expectedAmountText: '-$100.00', note: 'Unverified: depends on the browser accepting "1e2" in type=number.' },
];
