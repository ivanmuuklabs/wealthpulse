/**
 * Datasets for Expenses behaviours NOT in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesStateInteractionScenarios.ts:
 * component-state lifecycle (leaving the tab), add-form state after save,
 * the form's mount-time default date, adds dated outside the selected month,
 * adding while a sort is active, literal (non-regex) search, and the effect
 * of out-of-range rows on the Charts / Budgets totals.
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading ExpensesTab / reducer in src/App.jsx (main):
 *  - search, category filter, sort and the add form are useState inside ExpensesTab,
 *    which App unmounts when another tab is rendered => they reset on tab switch;
 *    selectedMonth lives in the reducer and survives.
 *  - fDate is initialised once at mount (15th of the month selected AT MOUNT);
 *    it does not follow later month-button clicks.
 *  - handleAdd clears description/amount and closes the form; date and category persist.
 *  - search is a literal, case-insensitive "includes" (not a regex).
 *  - getMonthTransactions only counts dates starting with "2026-MM" (Jan-Mar), so
 *    rows outside that range are booked but counted nowhere.
 *
 * Seeded rows: with Math.random stubbed to 0 (tests/helpers/expensesSetup.ts) every
 * month has 15 rows totalling $1,382.00, all dated day 01. Assertions below are on
 * unique "QA-" rows unless a count/total is stated for the whole month.
 */
import type { ExpenseInput } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';
import { FILTER_SEED } from './expensesFilterSortScenarios';

export { FILTER_SEED };

/** Form values expected when the form is reopened after a save. */
export interface FormStateAfterSaveScenario {
  id: string;
  purpose: string;
  add: ExpenseInput & { category: NonNullable<ExpenseInput['category']>; date: string };
  /** Values shown in the form when it is opened again. */
  expectedReopened: { description: ''; amount: ''; category: string; date: string };
  note?: string;
}

export const FORM_STATE_AFTER_SAVE_SCENARIOS: FormStateAfterSaveScenario[] = [
  {
    id: 'form-keeps-date-and-category',
    purpose: 'after Save, description/amount are cleared but date and category keep the last values',
    add: { description: 'QA-Persist', amount: '12.00', category: 'Shopping', date: '2026-03-02' },
    expectedReopened: { description: '', amount: '', category: 'Shopping', date: '2026-03-02' },
    note: 'Characterizes current behaviour (handleAdd resets only fDesc/fAmt); desired policy unconfirmed.',
  },
];

/** Mount-time default date: the form does not follow month changes made afterwards. */
export interface StaleDefaultDateScenario {
  id: string;
  purpose: string;
  /** Month buttons clicked after the Expenses tab is mounted (mounted in Mar). */
  switchToMonth: 'Feb';
  /** Added WITHOUT touching the date input. */
  add: ExpenseInput;
  expectedDefaultDate: string;
  visibleInSwitchedMonth: boolean;
  visibleInMonth: 'Mar';
  note: string;
}

export const STALE_DEFAULT_DATE_SCENARIO: StaleDefaultDateScenario = {
  id: 'stale-default-date',
  purpose: 'row added in Feb with the untouched default date is dated in March and so is not shown in Feb',
  switchToMonth: 'Feb',
  add: { description: 'QA-StaleDate', amount: '8.00', category: 'Food' },
  expectedDefaultDate: '2026-03-15',
  visibleInSwitchedMonth: false,
  visibleInMonth: 'Mar',
  note: 'Characterization: likely a UX defect (form default should follow selected month); policy unconfirmed.',
};

/** Component state is lost when the user leaves the tab; the month is kept. */
export interface TabLeaveResetScenario {
  id: string;
  purpose: string;
  /** Applied on top of FILTER_SEED before leaving. */
  state: { search: string; category: 'Food'; sort: Array<'Amount'> };
  leaveVia: 'Budgets';
  expectedAfterReturn: {
    search: '';
    category: 'All';
    /** Total rows in March: 15 seeded + FILTER_SEED rows. */
    rowCount: number;
    /** Default sort is Date desc: QA-Beta (03-20) is newest; seeded rows are dated 03-01. */
    firstRow: string;
    month: 'Mar';
  };
}

export const TAB_LEAVE_RESET_SCENARIO: TabLeaveResetScenario = {
  id: 'tab-leave-resets-filters',
  purpose: 'search, category filter and sort reset to defaults after visiting another tab and coming back',
  state: { search: 'QA-', category: 'Food', sort: ['Amount'] },
  leaveVia: 'Budgets',
  expectedAfterReturn: {
    search: '',
    category: 'All',
    rowCount: BASELINE.count + FILTER_SEED.length,
    firstRow: 'QA-Beta',
    month: 'Mar',
  },
};

/** Row dated in another seeded month: booked, but hidden in the current month. */
export interface OtherMonthAddScenario {
  id: string;
  purpose: string;
  add: ExpenseInput;
  addedFrom: 'Mar';
  hiddenIn: Array<'Mar'>;
  visibleIn: 'Feb';
  /** Mar row count and total must be unchanged by the add. */
  marCountAfter: number;
  marTotalAfter: number;
  febCountAfter: number;
  febTotalAfter: number;
}

export const OTHER_MONTH_ADD_SCENARIO: OtherMonthAddScenario = {
  id: 'add-dated-other-month',
  purpose: 'a Feb-dated row added from the March view does not change March count/total and appears in Feb',
  add: { description: 'QA-OtherMonth', amount: '70.00', category: 'Health', date: '2026-02-10' },
  addedFrom: 'Mar',
  hiddenIn: ['Mar'],
  visibleIn: 'Feb',
  marCountAfter: BASELINE.count,
  marTotalAfter: BASELINE.total,
  febCountAfter: BASELINE.count + 1,
  febTotalAfter: BASELINE.total + 70,
};

/** Adding while a sort is active must slot the new row into the sorted order. */
export interface AddUnderSortScenario {
  id: string;
  purpose: string;
  /** FILTER_SEED is added first and search "QA-" applied. */
  sortClicks: Array<'Amount'>;
  add: ExpenseInput;
  /** Order of QA- rows after the add. Amounts: Alpha 10, Delta 50, Gamma 99.99, Beta 250.50. */
  expectedOrderAfterAdd: string[];
  /** After one more click on Amount (toggles to desc). */
  expectedOrderAfterToggle: string[];
}

export const ADD_UNDER_SORT_SCENARIO: AddUnderSortScenario = {
  id: 'add-under-amount-asc',
  purpose: 'a row added while Amount ascending is active appears in its sorted position, not at the top',
  sortClicks: ['Amount', 'Amount'],
  add: { description: 'QA-Delta', amount: '50.00', category: 'Food', date: '2026-03-25' },
  expectedOrderAfterAdd: ['QA-Alpha', 'QA-Delta', 'QA-Gamma', 'QA-Beta'],
  expectedOrderAfterToggle: ['QA-Beta', 'QA-Gamma', 'QA-Delta', 'QA-Alpha'],
};

/** Search is a literal substring match: regex metacharacters have no special meaning. */
export interface LiteralSearchScenario {
  id: string;
  purpose: string;
  query: string;
  exactCount: number;
  expectHidden: string[];
}

/** Applied on top of FILTER_SEED. "QA-" followed by any char would match under a regex. */
export const LITERAL_SEARCH_SCENARIOS: LiteralSearchScenario[] = [
  { id: 'lit-dot', purpose: '"." is literal: "QA-." matches no row (a regex would match QA-A/B/G)', query: 'QA-.', exactCount: 0, expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'] },
  { id: 'lit-wildcard', purpose: '".*" is literal and matches nothing', query: '.*', exactCount: 0, expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'] },
  { id: 'lit-paren', purpose: 'an unbalanced "(" does not throw and yields the empty state', query: '(', exactCount: 0, expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'] },
];

/**
 * Rows dated outside Jan-Mar 2026 are booked but must not alter the Charts
 * "Total Spent" or Budgets "Total Spent" in any month (all equal the baseline).
 * Pairs with PERIOD_SCENARIOS per-before-range / per-after-range (visible nowhere).
 */
export interface OutOfRangeCrossTabScenario {
  id: string;
  purpose: string;
  inputs: ExpenseInput[];
  expectedTotalSpentPerMonth: number;
  expectedTransactionsPerMonth: number;
  months: Array<'Jan' | 'Feb' | 'Mar'>;
  note?: string;
}

export const OUT_OF_RANGE_CROSS_TAB_SCENARIO: OutOfRangeCrossTabScenario = {
  id: 'out-of-range-not-counted',
  purpose: 'Dec-2025 and Apr-2026 rows leave Charts and Budgets totals unchanged in every month',
  inputs: [
    { description: 'QA-Dec2025', amount: '500.00', category: 'Shopping', date: '2025-12-31' },
    { description: 'QA-Apr2026', amount: '500.00', category: 'Shopping', date: '2026-04-01' },
  ],
  expectedTotalSpentPerMonth: BASELINE.total,
  expectedTransactionsPerMonth: BASELINE.count,
  months: ['Jan', 'Feb', 'Mar'],
  note: 'Characterization: the rows are silently dropped from every view; desired policy unconfirmed.',
};
