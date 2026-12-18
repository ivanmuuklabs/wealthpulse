/**
 * Datasets for Expenses scenarios NOT covered by expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesStateEdgeScenarios.ts (generated after PR #162).
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived from
 * reading ExpensesTab / reducer in src/App.jsx (branch tests/expenses-state-negative-specs-pr114):
 *  - search / category filter / sort / form fields are LOCAL state of ExpensesTab, so they
 *    reset when the user leaves the Expenses tab and comes back (component remounts)
 *  - selectedMonth lives in the reducer, so it SURVIVES a tab switch
 *  - the form date is initialised ONCE at mount from selectedMonth (`2026-MM-15`);
 *    switching month inside the tab does NOT change it, and it is not reset after Save
 *  - handleAdd resets only description and amount; date and category are kept
 *  - search is `if (search)`, so a whitespace-only query is truthy and filters
 *  - amount is parseFloat of a type=number input
 *  - LOGOUT replaces the state with a freshly generated (random) seed
 *
 * NOTE: expensesFilterSortScenarios.ts says "form default date follows selected month".
 * That only holds when the tab is (re)mounted after the month was chosen; see
 * FORM_DEFAULT_DATE_SCENARIOS below (unverified in a browser).
 *
 * Seeded rows are random: every expectation concerns rows ADDED here, tagged "QA-".
 */
import type { ExpenseInput } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/**
 * The add-form date is fixed at mount. Rows saved WITHOUT an explicit date inherit it.
 * `date` is intentionally omitted from the inputs so the default is what is under test.
 */
export interface FormDefaultDateScenario {
  id: string;
  purpose: string;
  /** Month selected before opening the Expenses tab (app starts on Mar) */
  monthBeforeOpeningTab: Month;
  /** Month selected AFTER the tab is open (null = none) */
  monthSelectedInsideTab: Month | null;
  /** Re-open Expenses (go to another tab and back) before adding */
  remountTabBeforeAdd: boolean;
  input: ExpenseInput; // no date on purpose
  /** Date the saved row is expected to carry */
  expectedDate: string;
  /** Month where the row is listed */
  visibleIn: Month;
  note?: string;
}

export const FORM_DEFAULT_DATE_SCENARIOS: FormDefaultDateScenario[] = [
  {
    id: 'form-date-default-march',
    purpose: 'baseline: opening the tab in March defaults the form date to 2026-03-15',
    monthBeforeOpeningTab: 'Mar', monthSelectedInsideTab: null, remountTabBeforeAdd: false,
    input: { description: 'QA-DefDate Mar', amount: '12.00', category: 'Food' },
    expectedDate: '2026-03-15', visibleIn: 'Mar',
  },
  {
    id: 'form-date-stale-after-month-switch',
    purpose: 'switching to Jan inside the tab does not move the form date: row lands in Mar, not Jan',
    monthBeforeOpeningTab: 'Mar', monthSelectedInsideTab: 'Jan', remountTabBeforeAdd: false,
    input: { description: 'QA-DefDate Stale', amount: '13.00', category: 'Food' },
    expectedDate: '2026-03-15', visibleIn: 'Mar',
    note: 'Characterization of current behaviour (derived from useState initialiser); possible UX defect, confirm intended policy.',
  },
  {
    id: 'form-date-follows-month-after-remount',
    purpose: 'after leaving and re-entering Expenses with Jan selected, the default date is 2026-01-15',
    monthBeforeOpeningTab: 'Mar', monthSelectedInsideTab: 'Jan', remountTabBeforeAdd: true,
    input: { description: 'QA-DefDate Remount', amount: '14.00', category: 'Food' },
    expectedDate: '2026-01-15', visibleIn: 'Jan',
  },
];

/** Date and category are NOT reset after Save; only description and amount are. */
export const FORM_RETAINS_FIELDS_SCENARIO = {
  id: 'form-retains-date-category',
  purpose: 'a second add that only fills description/amount inherits the first row date and category',
  first: { description: 'QA-Retain One', amount: '21.00', category: 'Health', date: '2026-03-07' } as ExpenseInput,
  /** Only description and amount are typed for the second row */
  second: { description: 'QA-Retain Two', amount: '22.00' } as ExpenseInput,
  expectedSecond: { category: 'Health', date: '2026-03-07' },
  search: 'QA-Retain',
  expectedCount: 2,
  expectedTotal: 43,
};

/** Local filter/sort state is lost on tab switch; the selected month is kept. */
export const STATE_RESET_ON_TAB_SWITCH_SCENARIO = {
  id: 'state-resets-after-tab-switch',
  purpose: 'search, category filter and sort reset to defaults after visiting another tab, month is kept',
  seed: [
    { description: 'QA-Reset Food', amount: '40.00', category: 'Food', date: '2026-02-10' },
    { description: 'QA-Reset Health', amount: '60.00', category: 'Health', date: '2026-02-11' },
  ] as ExpenseInput[],
  month: 'Feb' as Month,
  before: { search: 'QA-Reset', category: 'Food', sortColumn: 'Amount' as const, sortClicks: 1 },
  leaveToTab: 'Budgets',
  after: {
    searchValue: '',
    categoryValue: 'All',
    monthStillSelected: 'Feb' as Month,
    /** hidden-by-filter row is listed again */
    visible: ['QA-Reset Food', 'QA-Reset Health'],
  },
  note: 'Default sort after remount is date desc; assert on rows/inputs, not on seeded rows.',
};

/** A whitespace-only query is truthy in `if (search)`, so it filters on a literal space. */
export const WHITESPACE_SEARCH_SCENARIO = {
  id: 'srch-whitespace-only',
  purpose: 'query " " matches descriptions containing a space and hides those without one',
  seed: [
    { description: 'QA-Has Space', amount: '5.00', category: 'Food', date: '2026-03-06' },
    { description: 'QA-NoSpace', amount: '6.00', category: 'Food', date: '2026-03-06' },
  ] as ExpenseInput[],
  query: ' ',
  expectVisible: ['QA-Has Space'],
  expectHidden: ['QA-NoSpace'],
  note: 'Seeded descriptions also contain spaces, so only visible/hidden checks on QA rows, never exact counts.',
};

/** Date-only search fragments that cannot hit descriptions or categories. */
export const DATE_FRAGMENT_SEARCH_SCENARIOS = [
  { id: 'srch-date-day-fragment', purpose: 'month-day fragment matches the date column', query: '03-27', seed: { description: 'QA-DateFrag A', amount: '7.00', category: 'Transport', date: '2026-03-27' } as ExpenseInput, expectVisible: ['QA-DateFrag A'] },
  { id: 'srch-date-no-cross-month', purpose: 'a Feb date fragment does not list a March row while March is selected', query: '2026-02-27', seed: { description: 'QA-DateFrag B', amount: '8.00', category: 'Transport', date: '2026-03-27' } as ExpenseInput, expectHidden: ['QA-DateFrag B'], exactCount: 0 },
];

/** Sort order must be re-applied when a new row is added under an active sort. */
export const SORT_PERSISTS_ON_ADD_SCENARIO = {
  id: 'sort-reapplied-after-add',
  purpose: 'with Amount ascending active, a new mid-value row is inserted in order, not appended',
  seed: [
    { description: 'QA-Sort Low', amount: '5.00', category: 'Food', date: '2026-03-10' },
    { description: 'QA-Sort High', amount: '500.00', category: 'Housing', date: '2026-03-10' },
  ] as ExpenseInput[],
  search: 'QA-Sort',
  sort: { column: 'Amount' as const, clicks: 2 as const }, // 2 clicks = ascending
  orderBeforeAdd: ['QA-Sort Low', 'QA-Sort High'],
  added: { description: 'QA-Sort Mid', amount: '50.00', category: 'Shopping', date: '2026-03-10' } as ExpenseInput,
  orderAfterAdd: ['QA-Sort Low', 'QA-Sort Mid', 'QA-Sort High'],
};

/** Amount strings accepted by a type=number input and parsed with parseFloat. */
export const AMOUNT_PARSE_SCENARIOS = [
  { id: 'amt-exponent', purpose: 'exponent notation is accepted by type=number: 1e2 posts as $100.00', input: { description: 'QA-Amt Exp', amount: '1e2', category: 'Food', date: '2026-03-08' } as ExpenseInput, expectedDisplay: '-$100.00', note: 'Unverified: depends on the browser accepting "e" in fill().' },
  { id: 'amt-leading-dot', purpose: '.5 posts as $0.50', input: { description: 'QA-Amt Dot', amount: '.5', category: 'Food', date: '2026-03-08' } as ExpenseInput, expectedDisplay: '-$0.50' },
  { id: 'amt-leading-zeros', purpose: '007.50 posts as $7.50', input: { description: 'QA-Amt Zeros', amount: '007.50', category: 'Food', date: '2026-03-08' } as ExpenseInput, expectedDisplay: '-$7.50' },
];

/** LOGOUT rebuilds state from a fresh seed: rows added in the session do not survive. */
export const LOGOUT_RESETS_EXPENSES_SCENARIO = {
  id: 'logout-discards-added-rows',
  purpose: 'a row added before Sign Out is gone after signing in again (data is in-memory)',
  seed: { description: 'QA-Logout Row', amount: '19.00', category: 'Food', date: '2026-03-09' } as ExpenseInput,
  expectedAfterRelogin: { search: 'QA-Logout Row', count: 0 },
  note: 'Seeded rows are regenerated randomly, so assert only that the QA row is absent. Credentials come from the existing login helper.',
};
