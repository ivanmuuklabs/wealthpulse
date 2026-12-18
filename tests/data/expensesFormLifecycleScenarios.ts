/**
 * Datasets for Expenses scenarios NOT present in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts, expensesStateEdgeScenarios.ts or
 * expensesSearchFilterNegativeScenarios.ts (generated after PR #183).
 *
 * Data only: no spec consumes this file. Not executed. Expectations are derived
 * from reading ExpensesTab / reducer / DashboardTab / BudgetsTab in src/App.jsx
 * (branch main), not from running the app:
 *  - ExpensesTab owns search, category filter, sort and the add-form state with
 *    useState, so ALL of it is reset when the user leaves the tab and returns
 *    (the tab unmounts). Transactions live in the reducer and survive.
 *  - The form date is initialised ONCE on mount to `2026-MM-15` of the selected
 *    month; switching month inside the tab does not update it.
 *  - handleAdd returns silently when description or amount is empty (form stays
 *    open, typed values are kept). After a successful save only description and
 *    amount are cleared; category and date keep their values; the form closes.
 *  - Form category defaults to "Food". Amount input is type=number, parsed with parseFloat.
 *  - LOGOUT resets state to initialState with freshly generated (random) transactions.
 *
 * Seeded rows are random, so expectations concern rows ADDED here (prefix "QA-")
 * or DELTAS against values read from the UI before the action.
 */
import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/** Same list and order as CATEGORIES in src/App.jsx. */
export const ALL_CATEGORIES: ExpenseCategory[] = [
  'Housing', 'Food', 'Transport', 'Entertainment',
  'Health', 'Utilities', 'Shopping', 'Subscriptions',
];

/** Category dropdown of the filter bar: "All Categories" first, then ALL_CATEGORIES. */
export const FILTER_DROPDOWN_OPTIONS = ['All Categories', ...ALL_CATEGORIES];

/**
 * One uniquely-tagged row per category (same month, same amount, distinct dates).
 * For each category: filtering by it with search "QA-Cat" must list exactly that row.
 */
export const CATEGORY_MATRIX_SEED: ExpenseInput[] = ALL_CATEGORIES.map((category, i) => ({
  description: `QA-Cat ${category}`,
  amount: '5.00',
  category,
  date: `2026-03-${String(i + 1).padStart(2, '0')}`,
}));

export const CATEGORY_MATRIX_SCENARIOS = ALL_CATEGORIES.map((category) => ({
  id: `catmx-${category.toLowerCase()}`,
  purpose: `filter "${category}" + search "QA-Cat" shows only the ${category} row`,
  category,
  query: 'QA-Cat',
  expectVisible: [`QA-Cat ${category}`],
  expectHidden: ALL_CATEGORIES.filter((c) => c !== category).map((c) => `QA-Cat ${c}`),
  exactCount: 1,
  exactTotal: 5,
}));

/** Form defaults: category "Food" is preselected, date is the 15th of the month the tab mounted in. */
export const FORM_DEFAULTS_SCENARIO = {
  id: 'form-defaults-on-open',
  purpose: 'a row saved with only description+amount gets category Food and date 2026-03-15',
  mountedInMonth: 'Mar' as Month,
  input: { description: 'QA-Defaults', amount: '8.00' } as ExpenseInput,
  expectedRow: { description: 'QA-Defaults', category: 'Food', date: '2026-03-15', amount: '-$8.00' },
};

/** Form date is NOT re-derived when the month buttons change inside the tab. */
export const FORM_DATE_AFTER_MONTH_SWITCH_SCENARIO = {
  id: 'form-date-stale-after-month-switch',
  purpose: 'open Expenses in Mar, switch to Feb, open the form: date is still 2026-03-15 (characterization)',
  mountedInMonth: 'Mar' as Month,
  switchTo: 'Feb' as Month,
  expectedFormDate: '2026-03-15',
  input: { description: 'QA-StaleDate', amount: '6.00' } as ExpenseInput,
  /** Saved with the untouched default date, so it is listed under Mar, not under the visible Feb */
  expectVisibleIn: 'Mar' as Month,
  expectHiddenIn: ['Feb'] as Month[],
  note: 'Likely UX gap: the user is looking at Feb and the new row disappears. Desired policy (unconfirmed): default date follows the selected month.',
};

/** Leaving the tab and coming back re-initialises the form date from the then-selected month. */
export const FORM_DATE_AFTER_REMOUNT_SCENARIO = {
  id: 'form-date-follows-month-after-remount',
  purpose: 'select Feb (Budgets tab month buttons), open Expenses, open form: date is 2026-02-15',
  selectMonthOn: 'Budgets' as const,
  month: 'Feb' as Month,
  expectedFormDate: '2026-02-15',
};

/** Successful save: what is cleared and what is kept. */
export const FORM_AFTER_SAVE_SCENARIO = {
  id: 'form-after-save-retains-category-and-date',
  purpose: 'after Save the form closes; reopening shows empty description/amount but the previous category and date',
  input: { description: 'QA-Keep', amount: '10.00', category: 'Shopping', date: '2026-03-20' } as ExpenseInput,
  expectedAfterReopen: { description: '', amount: '', category: 'Shopping', date: '2026-03-20' },
};

/** Rejected submit: form stays open and keeps what was typed. */
export const FORM_REJECTED_SUBMIT_SCENARIOS = [
  {
    id: 'form-reject-empty-desc-keeps-amount',
    purpose: 'empty description: nothing is posted, the form stays open and the amount stays typed',
    input: { description: '', amount: '42.00' } as ExpenseInput,
    expectFormOpen: true,
    expectRetained: { description: '', amount: '42.00' },
    expectNewRow: false,
  },
  {
    id: 'form-reject-empty-amount-keeps-desc',
    purpose: 'empty amount: nothing is posted, the form stays open and the description stays typed',
    input: { description: 'QA-NoAmount', amount: '' } as ExpenseInput,
    expectFormOpen: true,
    expectRetained: { description: 'QA-NoAmount', amount: '' },
    expectNewRow: false,
  },
];

/**
 * Number-input parsing (parseFloat). Only strings a type=number field accepts are
 * listed (non-numeric text cannot be entered, so it is not a dataset row).
 */
export const NUMERIC_FORMAT_SCENARIOS = [
  { id: 'num-exponent', purpose: 'exponent notation is accepted by type=number and parsed to 100', input: { description: 'QA-Exp', amount: '1e2' } as ExpenseInput, expectedDisplayed: '-$100.00' },
  { id: 'num-leading-dot', purpose: 'amount without leading zero', input: { description: 'QA-Dot', amount: '.5' } as ExpenseInput, expectedDisplayed: '-$0.50' },
  { id: 'num-leading-zeros', purpose: 'leading zeros are dropped by parseFloat', input: { description: 'QA-Zeros', amount: '007.50' } as ExpenseInput, expectedDisplayed: '-$7.50' },
];

/**
 * Cross-tab propagation: a row added in Expenses must be reflected in Dashboard and
 * Budgets for the same month, and must not change another month. Assert DELTAS against
 * values read from the UI before adding (seeded rows are random).
 */
export const CROSS_TAB_PROPAGATION_SCENARIO = {
  id: 'xtab-added-row-updates-dashboard-and-budgets',
  purpose: 'a $40 Food row dated 2026-03-31 raises Dashboard Total Spent/Transactions and Budgets Food spent for Mar only',
  input: { description: 'QA-Prop', amount: '40.00', category: 'Food', date: '2026-03-31' } as ExpenseInput,
  month: 'Mar' as Month,
  expected: {
    dashboardTransactionsDelta: 1,
    dashboardTotalSpentDelta: 40,
    budgetsFoodSpentDelta: 40,
    budgetsTotalSpentDelta: 40,
    /** Latest date in the month: sorted first in Recent Transactions (stable sort, row is prepended) */
    recentTransactionsFirstRow: 'QA-Prop',
  },
  /** Other months must be unchanged */
  unchangedMonths: ['Jan', 'Feb'] as Month[],
  note: 'Recent-transactions order on a date tie with a seeded 2026-03-31 row relies on the sort being stable (assumed).',
};

/** Tab navigation resets Expenses UI state but keeps the data. */
export const TAB_RETURN_RESET_SCENARIO = {
  id: 'tab-return-resets-filters-keeps-rows',
  purpose: 'search, category filter and sort are cleared after visiting another tab; added rows remain',
  seed: [{ description: 'QA-Return', amount: '15.00', category: 'Health', date: '2026-03-09' }] as ExpenseInput[],
  filtersBeforeLeaving: { query: 'QA-Return', category: 'Health', sort: { column: 'Amount' as const, clicks: 1 as const } },
  leaveTo: 'Budgets' as const,
  expectedAfterReturn: {
    searchValue: '',
    categoryValue: 'All Categories',
    /** default sort: date, descending */
    defaultOrderDateDesc: true,
    rowStillListedWithSearch: 'QA-Return',
  },
};

/** Sign out discards session data: rows added by the user are gone after signing back in. */
export const LOGOUT_RESET_SCENARIO = {
  id: 'logout-discards-added-rows',
  purpose: 'a row added before Sign Out is not listed after signing in again (state is re-seeded)',
  input: { description: 'QA-Logout', amount: '9.00', category: 'Food', date: '2026-03-10' } as ExpenseInput,
  search: 'QA-Logout',
  expectedCountAfterRelogin: 0,
  note: 'Uses the app login screen; read the credentials from the project fixture/env convention, not from this file.',
};
