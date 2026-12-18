/**
 * Datasets for Expenses scenarios NOT covered by expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesStateEdgeScenarios.ts
 * (generated after PR #114).
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading ExpensesTab / reducer in src/App.jsx (main):
 *  - form `fDate` is useState initialised ONCE when ExpensesTab mounts
 *    (`2026-<selectedMonth+1>-15`); clicking a month button afterwards does NOT
 *    update it, and after Save only description/amount are cleared
 *    (date and category are kept)
 *  - selectedMonth lives in the global reducer; search, category filter, sort and
 *    the form open/closed flag are ExpensesTab-local state, so they reset when the
 *    user leaves the Expenses tab and comes back (the tab is unmounted)
 *  - handleAdd keeps the description untrimmed and uses parseFloat for the amount
 *  - search is `search.toLowerCase()` substring on description / category / date,
 *    untrimmed; a whitespace-only query is truthy and therefore filters
 *  - rows render the amount as `-{fmt(amount)}`; footer is "N transaction(s)"
 *    (singular only when N === 1) and "Total: {fmt(sum)}"
 *  - rows are scoped to the selected month by date prefix `2026-MM`
 *
 * Seeded rows are random, so every expectation concerns rows ADDED here. All
 * descriptions use the "QA-" prefix, which never occurs in seeded descriptions.
 * `exactCount` / `exactTotal` are only set when the query cannot match a seeded
 * row (seeded descriptions contain no "<", no "QA-", and seeded dates in a month
 * never contain another month's prefix).
 */
import type { ExpenseInput } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/* ---------- 1. Add-expense form: stale default date and retained fields ---------- */

export interface FormDefaultDateScenario {
  id: string;
  purpose: string;
  /** Month selected BEFORE opening the Expenses tab (e.g. via the Overview month buttons). */
  monthBeforeOpeningTab: Month;
  /** Month clicked AFTER the tab is mounted (null = none). */
  monthClickedInsideTab: Month | null;
  /** Date shown in the form's date input when the form is opened, untouched. */
  expectedDefaultDate: string;
  /** Row saved with that untouched date; description/amount are the only fields typed. */
  input: ExpenseInput;
  /** Month the saved row is visible in; used to verify where the row lands. */
  rowVisibleIn: Month;
  note?: string;
}

export const FORM_DEFAULT_DATE_SCENARIOS: FormDefaultDateScenario[] = [
  {
    id: 'form-default-follows-month-at-mount',
    purpose: 'default date uses the month selected when the Expenses tab opens (Jan -> 2026-01-15)',
    monthBeforeOpeningTab: 'Jan',
    monthClickedInsideTab: null,
    expectedDefaultDate: '2026-01-15',
    input: { description: 'QA-DefaultJan', amount: '12.00' },
    rowVisibleIn: 'Jan',
  },
  {
    id: 'form-default-stale-after-month-click',
    purpose: 'characterization: month button clicked inside the tab does not change the form default date, so the row lands in March, not the viewed month',
    monthBeforeOpeningTab: 'Mar',
    monthClickedInsideTab: 'Feb',
    expectedDefaultDate: '2026-03-15',
    input: { description: 'QA-StaleDefault', amount: '12.00' },
    rowVisibleIn: 'Mar',
    note: 'Likely UX gap (fDate is never synced to selectedMonth). Confirm intended behaviour; if the default should follow the month, flip expectedDefaultDate to 2026-02-15 and rowVisibleIn to Feb. Not run.',
  },
];

/** After Save the form closes; reopening it keeps date and category, clears text and amount. */
export const FORM_RETENTION_SCENARIO = {
  id: 'form-retains-date-and-category-after-save',
  purpose: 'after saving, description and amount are cleared but date and category keep their last values',
  input: { description: 'QA-Retain', amount: '8.00', category: 'Shopping', date: '2026-03-05' } as ExpenseInput,
  expectedAfterReopen: { description: '', amount: '', category: 'Shopping', date: '2026-03-05' },
};

/* ---------- 2. Rows added while filters are active ---------- */

export const ADD_WHILE_FILTERED_SCENARIO = {
  id: 'add-while-filtered-hidden-then-restored',
  purpose: 'a row that does not match the active filters is saved but not listed; clearing the filters reveals it',
  /** Set before adding */
  filters: { category: 'Food' as const, query: 'QA-' },
  seed: [{ description: 'QA-FoodVisible', amount: '5.00', category: 'Food', date: '2026-03-10' }] as ExpenseInput[],
  added: { description: 'QA-HousingHidden', amount: '40.00', category: 'Housing', date: '2026-03-10' } as ExpenseInput,
  /** With filters still active */
  whileFiltered: { visible: ['QA-FoodVisible'], hidden: ['QA-HousingHidden'], count: 1, total: 5 },
  /** After category reset to All (query "QA-" kept) */
  afterCategoryAll: { visible: ['QA-FoodVisible', 'QA-HousingHidden'], count: 2, total: 45 },
};

/* ---------- 3. View state: what survives and what resets ---------- */

export const SORT_PERSISTS_ACROSS_MONTH_SCENARIO = {
  id: 'sort-persists-across-month',
  purpose: 'amount-ascending sort stays active when the month changes',
  steps: [{ column: 'Amount' as const, clicks: 2 }],
  /** Rows added in Feb; with search "QA-Sort" the order must be ascending by amount */
  switchTo: 'Feb' as Month,
  inputs: [
    { description: 'QA-Sort Big', amount: '500.00', category: 'Food', date: '2026-02-03' },
    { description: 'QA-Sort Small', amount: '5.00', category: 'Food', date: '2026-02-20' },
    { description: 'QA-Sort Mid', amount: '50.00', category: 'Food', date: '2026-02-10' },
  ] as ExpenseInput[],
  search: 'QA-Sort',
  expectedOrder: ['QA-Sort Small', 'QA-Sort Mid', 'QA-Sort Big'],
};

export const TAB_LEAVE_RESETS_VIEW_STATE_SCENARIO = {
  id: 'leave-tab-resets-filters-sort-keeps-month-and-rows',
  purpose: 'search, category and sort reset after visiting another tab; month and added rows persist',
  month: 'Feb' as Month,
  added: { description: 'QA-TabLeave', amount: '9.00', category: 'Health', date: '2026-02-12' } as ExpenseInput,
  before: { search: 'QA-TabLeave', category: 'Health', sort: { column: 'Amount' as const, clicks: 2 } },
  /** Leave to this sidebar tab and return via the "Expenses" sidebar button */
  leaveVia: 'Budgets' as const,
  after: {
    searchValue: '',
    categoryValue: 'All',
    /** default sort is date descending */
    defaultSort: 'date desc',
    monthStillSelected: 'Feb' as Month,
    /** row still present: search "QA-TabLeave" must list it again */
    rowStillExists: 'QA-TabLeave',
  },
  note: 'Reducer keeps transactions/month; ExpensesTab local state is lost on unmount. Not run.',
};

/* ---------- 4. Search text edge cases (variants of the search family) ---------- */

export interface SearchTextScenario {
  id: string;
  purpose: string;
  /** Rows to add (March) before searching */
  seed: ExpenseInput[];
  query: string;
  expectVisible: string[];
  expectHidden: string[];
  exactCount?: number;
  exactTotal?: number;
  /** Month the query is run in, when not March */
  month?: Month;
}

export const SEARCH_TEXT_SCENARIOS: SearchTextScenario[] = [
  {
    id: 'srch-whitespace-only',
    purpose: 'a single space is a truthy query: rows whose description/category/date contain no space are hidden',
    seed: [
      { description: 'QA-NoSpace', amount: '1.00', category: 'Food', date: '2026-03-02' },
      { description: 'QA-With Space', amount: '2.00', category: 'Food', date: '2026-03-03' },
    ],
    query: ' ',
    expectVisible: ['QA-With Space'],
    expectHidden: ['QA-NoSpace'],
  },
  {
    id: 'srch-padded-description',
    purpose: 'description is stored untrimmed, so a query with the same leading spaces still matches',
    seed: [{ description: '  QA-Padded vendor  ', amount: '3.00', category: 'Food', date: '2026-03-04' }],
    query: '  qa-padded',
    expectVisible: ['QA-Padded vendor'],
    expectHidden: [],
    exactCount: 1,
    exactTotal: 3,
  },
  {
    id: 'srch-unicode-case',
    purpose: 'case-insensitive search works for accented characters (CAFÉ matches Café)',
    seed: [{ description: 'QA-Café Müller 東京', amount: '7.50', category: 'Food', date: '2026-03-06' }],
    query: 'QA-CAFÉ',
    expectVisible: ['QA-Café Müller 東京'],
    expectHidden: [],
    exactCount: 1,
    exactTotal: 7.5,
  },
  {
    id: 'srch-html-literal',
    purpose: 'markup characters are searched and rendered as literal text',
    seed: [{ description: 'QA-<b>bold</b>', amount: '4.00', category: 'Food', date: '2026-03-07' }],
    query: '<b>',
    expectVisible: ['QA-<b>bold</b>'],
    expectHidden: [],
    exactCount: 1,
    exactTotal: 4,
  },
  {
    id: 'srch-date-of-other-month',
    purpose: 'rows are month-scoped before search: a March date query finds nothing while viewing Feb',
    seed: [{ description: 'QA-MarRow', amount: '6.00', category: 'Food', date: '2026-03-08' }],
    query: '2026-03',
    expectVisible: [],
    expectHidden: ['QA-MarRow'],
    exactCount: 0,
    exactTotal: 0,
    month: 'Feb',
  },
];

/* ---------- 5. Footer wording and rendering of unusual rows ---------- */

export const FOOTER_WORDING_SCENARIO = {
  id: 'footer-singular-plural-zero',
  purpose: 'footer says "1 transaction" (no s), "2 transactions" and "0 transactions"',
  inputs: [
    { description: 'QA-Word One', amount: '10.00', category: 'Transport', date: '2026-03-09' },
    { description: 'QA-Word Two', amount: '20.00', category: 'Transport', date: '2026-03-09' },
  ] as ExpenseInput[],
  checks: [
    { search: 'QA-Word One', footer: '1 transaction', total: 10 },
    { search: 'QA-Word', footer: '2 transactions', total: 30 },
    { search: 'QA-Word none', footer: '0 transactions', total: 0 },
  ],
};

/** Characterization of the known negative-amount gap (see INVALID_INPUT_SCENARIOS): how it renders. */
export const NEGATIVE_AMOUNT_RENDER_SCENARIO = {
  id: 'negative-amount-render',
  purpose: 'a posted negative amount is prefixed with "-" by the row template, giving a double minus; footer shows a single minus',
  input: { description: 'QA-Refund', amount: '-50', category: 'Shopping', date: '2026-03-11' } as ExpenseInput,
  search: 'QA-Refund',
  expectedRowAmountText: '--$50.00',
  expectedFooter: { count: 1, totalText: '-$50.00' },
  note: 'Characterization only (Intl formats -50 as "-$50.00"; row template adds another "-"). Desired policy is probably reject; not run.',
};

/** A cleared date input posts a row with an empty date: it belongs to no month. */
export const EMPTY_DATE_SCENARIO = {
  id: 'empty-date-row-in-no-month',
  purpose: 'clearing the date input still posts (only description and amount are checked) but the row is visible in no month',
  input: { description: 'QA-NoDate', amount: '13.00', category: 'Food', date: '' } as ExpenseInput,
  search: 'QA-NoDate',
  visibleIn: null as Month | null,
  expectedCountInEachMonth: { Jan: 0, Feb: 0, Mar: 0 },
  note: 'Gap candidate: no date validation in handleAdd. Unverified that Playwright fill("") on type=date clears the value in the target browser. Not run.',
};

/**
 * Rows with identical date, category and amount: sort ties keep insertion order.
 * The reducer prepends new rows and sorts stably, so the later-added row is listed first
 * under date (both directions) and amount (both directions).
 */
export const SORT_TIE_ORDER_SCENARIO = {
  id: 'sort-tie-keeps-latest-first',
  purpose: 'equal sort keys do not reorder; the most recently added row stays first in both directions',
  search: 'QA-Tie',
  addOrder: [
    { description: 'QA-Tie First', amount: '60.00', category: 'Utilities', date: '2026-03-14' },
    { description: 'QA-Tie Second', amount: '60.00', category: 'Utilities', date: '2026-03-14' },
  ] as ExpenseInput[],
  expectedOrder: {
    dateDesc: ['QA-Tie Second', 'QA-Tie First'],
    dateAsc: ['QA-Tie Second', 'QA-Tie First'],
    amountDesc: ['QA-Tie Second', 'QA-Tie First'],
    amountAsc: ['QA-Tie Second', 'QA-Tie First'],
  },
  note: 'Relies on stable Array.prototype.sort and prepend in ADD_TRANSACTION; derived from source, not run.',
};
