/**
 * Datasets for Expenses scenarios NOT covered by expensesScenarios.ts,
 * expensesFilterSortScenarios.ts, expensesStateEdgeScenarios.ts,
 * expensesFormAndViewStateScenarios.ts or expensesCrossViewAndLifecycleScenarios.ts
 * (generated after PR #179).
 *
 * Data only: no spec consumes this file. NOT executed or compiled. Expectations are
 * derived from reading ExpensesTab, DashboardTab, BudgetsTab and the reducer in
 * src/App.jsx (main) and tests/helpers/expensesSetup.ts (Math.random stubbed to 0):
 *  - ExpensesTab is unmounted when another sidebar tab is opened, so its local state
 *    (form open flag, typed values, search, filter, sort) is lost; on remount the form
 *    date default is recomputed as `2026-<selectedMonth+1>-15` and category is "Food"
 *  - selectedMonth is global; MonthButton is shared by Dashboard, Expenses and Budgets
 *  - Dashboard and Budgets both use getMonthTransactions (prefix `2026-MM`), so rows
 *    dated outside Jan-Mar 2026 are counted nowhere
 *  - Budgets: Total Budget = sum of budgets = $4,350.00; Remaining = budget - spent;
 *    category card shows "<spent> of <budget>", `pct.toFixed(0)%` and "<x> left|over"
 *  - Dashboard: Net Savings = 6,500 - Total Spent; Recent Transactions = first 8 rows
 *    of the month in reducer order (date desc, stable; new rows are prepended first)
 *  - LOGOUT returns to initialState: activeTab "dashboard", month March, default budgets
 *
 * Baseline per month: 15 lines, $1,382.00 (BASELINE). Seeded rows are all dated day 01.
 * All added descriptions use the "QA-" prefix. Money fields are numbers; display text
 * is given separately where the app's formatting matters.
 */
import type { ExpenseInput } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/** Sum of initialState.budgets in src/App.jsx. */
export const TOTAL_BUDGET = 4350;
const REMAINING_BASELINE = TOTAL_BUDGET - BASELINE.total; // 2968

/* ---------- 1. Leaving the Expenses tab discards the form ---------- */

export const FORM_DISCARDED_ON_TAB_LEAVE_SCENARIO = {
  id: 'form-discarded-on-tab-leave',
  purpose: 'an open form with unsaved values is closed and reset after visiting Budgets and coming back; no row is created',
  month: 'Mar' as Month,
  typed: { description: 'QA-TabLeaveDraft', amount: '17.50', category: 'Health', date: '2026-03-22' } as ExpenseInput,
  leaveVia: 'Budgets' as const,
  /** After returning through the "Expenses" sidebar button */
  expectedAfterReturn: { formOpen: false, footer: { count: BASELINE.count, total: BASELINE.total } },
  /** After clicking "Add Expense" again the form shows defaults, not the draft */
  expectedFormAfterReopen: { description: '', amount: '', category: 'Food', date: '2026-03-15' },
  regressionCaught: 'form state hoisted into the global reducer / persisted across tabs, or a draft row posted on tab change',
  note: 'Contrast with FORM_TOGGLE_KEEPS_UNSAVED_INPUT_SCENARIO (toggle keeps values; tab leave does not). Derived from source; not run.',
};

export const FORM_DEFAULT_DATE_RESYNCS_AFTER_TAB_ROUND_TRIP_SCENARIO = {
  id: 'form-default-date-resyncs-after-tab-round-trip',
  purpose: 'the stale default date (month clicked inside the tab) is recomputed after leaving and re-entering Expenses',
  monthWhenTabOpened: 'Mar' as Month,
  monthClickedInsideTab: 'Feb' as Month,
  roundTripVia: 'Budgets' as const,
  expectedDefaultDateAfterReturn: '2026-02-15',
  input: { description: 'QA-ResyncedDate', amount: '12.00' } as ExpenseInput,
  rowVisibleIn: 'Feb' as Month,
  regressionCaught: 'default date still stuck on the first-mount month after remount',
  note: 'Complements FORM_DEFAULT_DATE_SCENARIOS (stale-after-click characterization). Not run.',
};

/* ---------- 2. Budgets tab reflects Expenses postings ---------- */

export const BUDGETS_REFLECT_ADDED_EXPENSE_SCENARIO = {
  id: 'budgets-reflect-added-expense',
  purpose: 'a Food row added in Expenses (March) changes Budgets totals and the Food card; other months are unchanged',
  /** Chosen so Food lands on exactly 20% of its $600 budget (16 seeded + 104). */
  input: { description: 'QA-BudgetFood', amount: '104.00', category: 'Food', date: '2026-03-31' } as ExpenseInput,
  expected: {
    Mar: {
      totalBudgetText: '$4,350.00',
      totalSpentText: '$1,486.00',
      remainingText: '$2,864.00',
      foodCard: { spentOfBudgetText: '$120.00 of $600.00', percentText: '20%', remainingText: '$480.00 left' },
    },
    Feb: { totalSpentText: '$1,382.00', remainingText: '$2,968.00' },
    Jan: { totalSpentText: '$1,382.00', remainingText: '$2,968.00' },
  },
  numeric: { marSpent: BASELINE.total + 104, marRemaining: REMAINING_BASELINE - 104 },
  regressionCaught: 'Budgets computing from a stale copy of the ledger, or leaking a March row into other months',
  note: 'Existing budget.comparison.spec only compares seeded Feb vs Mar; no spec posts an expense and then reads Budgets. Not run.',
};

export const BUDGETS_MONTH_SHARED_WITH_EXPENSES_SCENARIO = {
  id: 'budgets-month-shared-with-expenses',
  purpose: 'a month picked on Budgets is the month shown in Expenses (header label and rows); a row saved there shows in Budgets for that month only',
  clickInBudgets: 'Jan' as Month,
  expectedHeaderText: 'January 2026',
  /** Form default date follows the month at mount (Jan), so no date is typed */
  expectedDefaultDate: '2026-01-15',
  input: { description: 'QA-JanFromBudgets', amount: '25.00', category: 'Health' } as ExpenseInput,
  expectedExpensesJanFooter: { count: BASELINE.count + 1, total: BASELINE.total + 25 },
  expectedBudgetsTotalSpent: { Jan: '$1,407.00', Mar: '$1,382.00' },
  regressionCaught: 'per-tab month state, or the default form date ignoring the shared month on mount',
  note: 'Not run.',
};

/* ---------- 3. Rows outside Jan-Mar 2026 are counted nowhere ---------- */

export const OUT_OF_RANGE_ROWS_IGNORED_BY_DASHBOARD_AND_BUDGETS_SCENARIO = {
  id: 'out-of-range-rows-ignored-by-dashboard-and-budgets',
  purpose: 'rows dated Dec 2025, Apr 2026 or Mar 2027 are accepted but leave Dashboard and Budgets KPIs for every month unchanged',
  inputs: [
    { description: 'QA-Dec2025', amount: '10.00', category: 'Food', date: '2025-12-31' },
    { description: 'QA-Apr2026', amount: '20.00', category: 'Food', date: '2026-04-01' },
    { description: 'QA-Mar2027', amount: '30.00', category: 'Food', date: '2027-03-15' },
  ] as ExpenseInput[],
  expectedForEachMonth: {
    dashboard: { totalSpentText: '$1,382.00', transactionsKpi: BASELINE.count },
    budgets: { totalSpentText: '$1,382.00', remainingText: '$2,968.00', foodCardSpentOfBudgetText: '$16.00 of $600.00' },
  },
  regressionCaught: 'Dashboard/Budgets summing the whole ledger instead of the selected month, or a year-insensitive month filter',
  note: 'Mar 2027 relies on the `2026-` prefix in getMonthTransactions (source); desired policy for out-of-range dates is unconfirmed. Not run.',
};

/* ---------- 4. Dashboard details beyond the first row ---------- */

/** Nine rows on days 20-28 of March, $1..$9, all Food. Total added = $45.00. */
const NINE_RECENT_ROWS: ExpenseInput[] = Array.from({ length: 9 }, (_, i): ExpenseInput => ({
  description: `QA-Recent0${i + 1}`,
  amount: `${i + 1}.00`,
  category: 'Food',
  date: `2026-03-${String(20 + i)}`,
}));

export const DASHBOARD_RECENT_CAP_AND_NET_SAVINGS_SCENARIO = {
  id: 'dashboard-recent-cap-and-net-savings',
  purpose: 'Recent Transactions lists only the 8 newest rows of the month; Transactions KPI and Net Savings still count all rows',
  inputs: NINE_RECENT_ROWS,
  expected: {
    transactionsKpi: BASELINE.count + 9,
    totalSpentText: '$1,427.00',
    netSavingsText: '$5,073.00',
    /** Newest first; seeded rows (day 01) sort after every added row */
    recentTransactions: [
      'QA-Recent09', 'QA-Recent08', 'QA-Recent07', 'QA-Recent06',
      'QA-Recent05', 'QA-Recent04', 'QA-Recent03', 'QA-Recent02',
    ],
    recentCount: 8,
    notInRecent: ['QA-Recent01'],
  },
  regressionCaught: 'missing slice(0, 8) cap, ascending order, or KPI counting only the visible recent rows',
  note: 'Relies on the Math.random stub (all seeded rows dated day 01). Not run.',
};

export const DASHBOARD_SAME_DAY_TIE_SCENARIO = {
  id: 'dashboard-same-day-tie-latest-first',
  purpose: 'a row dated the same day as seeded rows (2026-03-01) is listed before them in Recent Transactions (prepended, stable sort)',
  input: { description: 'QA-TieDash', amount: '5.00', category: 'Food', date: '2026-03-01' } as ExpenseInput,
  expectedFirstRecent: 'QA-TieDash',
  regressionCaught: 'unstable ordering of equal dates after ADD_TRANSACTION',
  note: 'Depends on Array.prototype.sort stability and on the stub putting seeded rows on day 01. Not run.',
};

/* ---------- 5. Negative amount seen from other views (characterization) ---------- */

export const NEGATIVE_AMOUNT_CROSS_VIEW_SCENARIO = {
  id: 'negative-amount-cross-view',
  purpose: 'characterization: a posted -$50 Shopping row lowers Dashboard and Budgets totals and renders with a double minus in Recent Transactions',
  input: { description: 'QA-RefundDash', amount: '-50.00', category: 'Shopping', date: '2026-03-31' } as ExpenseInput,
  expected: {
    dashboard: { totalSpentText: '$1,332.00', transactionsKpi: BASELINE.count + 1, firstRecent: 'QA-RefundDash', firstRecentAmountText: '--$50.00' },
    budgets: {
      totalSpentText: '$1,332.00',
      remainingText: '$3,018.00',
      shoppingCard: { spentOfBudgetText: '-$20.00 of $400.00', percentText: '-5%', remainingText: '$420.00 left' },
    },
  },
  note: 'Gap candidate: desired policy is probably to reject negatives (see INVALID_INPUT_SCENARIOS). If rejected, this entry becomes "no change anywhere". Not run.',
};

/* ---------- 6. Sign Out resets the whole session, not only rows and month ---------- */

export const SIGN_OUT_RESETS_BUDGETS_AND_LANDING_SCENARIO = {
  id: 'sign-out-resets-budgets-and-landing-tab',
  purpose: 'after Sign Out and logging in again the app lands on Charts (Dashboard), month is March, edited budgets and added rows are gone',
  /** Budgets tab: Housing budget edited from 2000 to 2500 before signing out */
  budgetEdit: { category: 'Housing' as const, from: 2000, to: 2500, totalBudgetTextAfterEdit: '$4,850.00' },
  input: { description: 'QA-LostWithBudget', amount: '60.00', category: 'Utilities', date: '2026-03-12' } as ExpenseInput,
  signOutFrom: 'Expenses' as const,
  expectedAfterRelogin: {
    loginScreenShownAfterSignOut: true,
    landingTab: 'dashboard' as const,
    month: 'Mar' as Month,
    headerText: 'March 2026',
    dashboard: { totalSpentText: '$1,382.00', transactionsKpi: BASELINE.count },
    budgets: { totalBudgetText: '$4,350.00', housingBudgetInput: '2000' },
  },
  regressionCaught: 'LOGOUT keeping budgets, the active tab or ledger rows from the previous session',
  note: 'Derived from reducer LOGOUT (initialState + regenerated transactions). Login uses demo / demo123 via existing helpers. Not run.',
};
