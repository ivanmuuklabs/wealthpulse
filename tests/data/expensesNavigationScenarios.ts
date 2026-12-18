/**
 * Datasets for Expenses behaviours NOT covered by expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesInteractionScenarios.ts:
 *  - ExpensesTab local state (search / category / sort / form) is lost when the user leaves the tab
 *  - the add-form default date follows the selected month again after the tab is re-opened
 *  - sort direction reset when switching column, and sort kept across a month switch
 *  - an added expense is reflected on the Dashboard (count, total, recent list), only for its month
 *  - search is not trimmed and is a plain substring match (not a regex)
 *  - data lives in memory: it survives tab navigation, but not Sign Out
 *
 * Data only: no spec consumes this file. NOT executed. Expectations are derived from reading
 * ExpensesTab, DashboardTab and the reducer in src/App.jsx (branch tests/expenses-filter-sort-happy-pr89):
 *  - search / catFilter / sortBy / sortDir / form fields are useState inside ExpensesTab; the tab is
 *    unmounted when another tab is selected, so they reset to "", "All", date, desc and the form closes
 *  - selectedMonth lives in the reducer (SET_MONTH) and is NOT reset by tab changes
 *  - fDate is initialised on mount to `2026-<selectedMonth+1>-15`
 *  - toggleSort: same column flips direction; a new column starts at desc
 *  - search = description / category / date `includes` on the lowercased query, no trim, no regex
 *  - Dashboard: "Transactions" StatCard = month rows, "Total Spent" = month sum, "Recent Transactions"
 *    = first 8 rows of the month (list is date-desc)
 *  - LOGOUT replaces state with initialState + freshly generated transactions
 *
 * Seeded rows are random unless Math.random is stubbed (tests/helpers/expensesSetup.ts per
 * expensesScenarios.ts). Assert on rows with the unique "QA-" prefixes, or on DELTAS relative to a
 * value read before the action. Absolute figures are only valid under the stubbed baseline.
 */
import type { ExpenseInput } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';
import { NUMERIC_SORT_SEED } from './expensesInteractionScenarios';

/** Filters/sort/form are component state: leaving the Expenses tab resets them; data is kept. */
export const TAB_NAVIGATION_RESET_SCENARIO = {
  id: 'tab-navigation-resets-local-state',
  purpose: 'search, category filter, sort and open form are reset after visiting another tab; the added row is kept',
  add: { description: 'QA-NavReset', amount: '77.00', category: 'Shopping', date: '2026-03-12' } as ExpenseInput,
  activeSearch: 'QA-NavReset',
  activeCategory: 'Shopping' as const,
  activeSort: { column: 'Amount' as const, clicks: 2 as const }, // asc
  leaveVia: 'Budgets' as const,
  returnVia: 'Expenses' as const,
  expectedAfterReturn: {
    searchValue: '',
    categoryValue: 'All',
    formOpen: false,
    defaultSortColumn: 'Date',
    rowStillPresent: 'QA-NavReset',
  },
  regression: 'filters leaking across tabs, or the added expense being lost on tab change',
};

/** Form date is computed on mount, so a re-opened tab follows the month chosen meanwhile. */
export const FORM_DATE_AFTER_REMOUNT_SCENARIO = {
  id: 'form-default-date-after-tab-reopen',
  purpose: 'after switching to Feb and re-opening Expenses, the New Expense date defaults to 2026-02-15',
  startMonth: 'Mar' as const,
  switchTo: 'Feb' as const,
  leaveVia: 'Charts' as const,
  expectedDateValue: '2026-02-15',
  note: 'Complements STALE_FORM_DATE_SCENARIO (no remount => 2026-03-15). Together they show the default depends on mount time.',
};

/** Switching column starts at desc; month change does not reset the sort. */
export const SORT_STATE_SCENARIOS = {
  seed: NUMERIC_SORT_SEED,
  query: 'QA-Num',
  steps: [
    { id: 'amount-twice-asc', click: 'Amount', times: 2, expectedOrder: ['QA-Num Small', 'QA-Num Mid', 'QA-Num Big'] },
    // switching column must restart at desc: Shopping, Housing, Health
    { id: 'switch-to-category-desc', click: 'Category', times: 1, expectedOrder: ['QA-Num Big', 'QA-Num Small', 'QA-Num Mid'] },
    // switching back to Amount must also restart at desc (not remember asc)
    { id: 'switch-back-amount-desc', click: 'Amount', times: 1, expectedOrder: ['QA-Num Big', 'QA-Num Mid', 'QA-Num Small'] },
  ],
  sortKeptAcrossMonth: {
    id: 'sort-kept-across-month-switch',
    purpose: 'Amount desc stays active after Feb -> Mar round trip (sort is not reset by the month buttons)',
    column: 'Amount' as const,
    clicks: 1 as const,
    otherMonth: 'Feb' as const,
    homeMonth: 'Mar' as const,
    expectedOrderAfterReturn: ['QA-Num Big', 'QA-Num Mid', 'QA-Num Small'],
  },
};

/** Equal amounts must not be merged or dropped by the amount sort. */
export const AMOUNT_TIE_SCENARIO = {
  id: 'amount-sort-ties',
  purpose: 'two rows with the same amount both stay visible and are both counted in the footer',
  seed: [
    { description: 'QA-Tie A', amount: '25.00', category: 'Food', date: '2026-03-06' },
    { description: 'QA-Tie B', amount: '25.00', category: 'Food', date: '2026-03-06' },
  ] as ExpenseInput[],
  query: 'QA-Tie',
  column: 'Amount' as const,
  clicks: 1 as const,
  expectedCount: 2,
  expectedTotal: 50,
  /** Relative order of equal rows is not asserted (not specified by the app). */
};

/** Dashboard must reflect an expense added in the Expenses tab, for that month only. */
export const DASHBOARD_PROPAGATION_SCENARIO = {
  id: 'dashboard-reflects-added-expense',
  purpose: 'Transactions count, Total Spent and Recent Transactions update after adding an expense in March; February is unchanged',
  add: { description: 'QA-Dash', amount: '100.00', category: 'Food', date: '2026-03-31' } as ExpenseInput,
  month: 'Mar' as const,
  untouchedMonth: 'Feb' as const,
  /** Assert deltas against values read from the Dashboard before adding. */
  expectedDelta: { transactions: 1, totalSpent: 100 },
  /** Valid only with Math.random stubbed to 0 (see expensesScenarios BASELINE). */
  expectedAbsoluteUnderStub: {
    transactions: BASELINE.count + 1,
    totalSpentText: '$1,482.00',
  },
  /** 31 March is the latest possible date, so the row is within the first 8 "Recent Transactions". */
  expectedRecentRow: { text: 'QA-Dash', amountText: '-$100.00' },
  regression: 'dashboard totals out of sync with the ledger, or a March row leaking into February',
};

export interface SearchEdgeScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  query: string;
  expectVisible: string[];
  expectHidden: string[];
  note?: string;
}

/** Search is a raw, untrimmed, case-insensitive substring match. Only QA rows are asserted. */
export const SEARCH_EDGE_SCENARIOS: SearchEdgeScenario[] = [
  {
    id: 'srch-trailing-space',
    purpose: 'a trailing space is NOT trimmed: "QA-Num Big " matches nothing (descriptions have no trailing space)',
    seed: NUMERIC_SORT_SEED,
    query: 'QA-Num Big ',
    expectVisible: [],
    expectHidden: ['QA-Num Big', 'QA-Num Mid', 'QA-Num Small'],
    note: 'Characterization; desired trimming policy is unconfirmed.',
  },
  {
    id: 'srch-inner-space-mixed-case',
    purpose: 'multi-word, mixed-case query still matches one row',
    seed: NUMERIC_SORT_SEED,
    query: 'qa-NUM big',
    expectVisible: ['QA-Num Big'],
    expectHidden: ['QA-Num Mid', 'QA-Num Small'],
  },
  {
    id: 'srch-regex-chars-literal',
    purpose: 'regex metacharacters are literal: "(a+b)" matches the row containing it, ".*" matches none of the QA rows',
    seed: [
      { description: 'QA-Rx (a+b)', amount: '8.00', category: 'Food', date: '2026-03-04' },
      { description: 'QA-Rx plain', amount: '9.00', category: 'Food', date: '2026-03-05' },
    ],
    query: '(a+b)',
    expectVisible: ['QA-Rx (a+b)'],
    expectHidden: ['QA-Rx plain'],
  },
  {
    id: 'srch-wildcard-not-regex',
    purpose: '".*" must not behave as a wildcard',
    seed: [
      { description: 'QA-Rx2 one', amount: '8.00', category: 'Food', date: '2026-03-04' },
    ],
    query: '.*',
    expectVisible: [],
    expectHidden: ['QA-Rx2 one'],
  },
];

/** In-memory data: kept across tab changes, discarded by Sign Out (LOGOUT regenerates transactions). */
export const SESSION_PERSISTENCE_SCENARIO = {
  id: 'added-expense-lost-after-sign-out',
  purpose: 'an added expense survives tab navigation but disappears after Sign Out and signing in again',
  add: { description: 'QA-Session', amount: '13.00', category: 'Food', date: '2026-03-10' } as ExpenseInput,
  query: 'QA-Session',
  afterTabRoundTrip: { count: 1, total: 13 },
  afterSignOutAndLogin: { count: 0, total: 0 },
  note: 'Login credentials come from the existing auth setup in the test repo; do not hard-code here.',
};
