/**
 * Datasets for Expenses scenarios NOT covered by expensesScenarios.ts,
 * expensesFilterSortScenarios.ts, expensesStateEdgeScenarios.ts or
 * expensesFormAndViewStateScenarios.ts (generated after PR #127).
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading ExpensesTab, DashboardTab and the reducer in src/App.jsx (main):
 *  - the "Add Expense" button only toggles `showForm`; ExpensesTab stays mounted,
 *    so typed (unsaved) description/amount/category/date survive closing the form
 *  - handleAdd returns early (form stays open, values kept) when description or amount is empty
 *  - transactions and selectedMonth live in the global reducer: a row added in Expenses
 *    appears in the Dashboard ("Total Spent", "Transactions" KPI, "Recent Transactions"
 *    = first 8 month rows, date desc) and the top bar shows "<Month name> 2026"
 *  - LOGOUT rebuilds initialState with freshly generated transactions: added rows are lost
 *    and the month goes back to March
 *
 * Baseline per month (tests/helpers/expensesSetup.ts, Math.random stubbed to 0):
 * 15 lines, $1,382.00, seeded day = 1. Seeded rows therefore never date later than
 * the 2026-MM-01 used below as a tie-free "latest" marker (use dates >= day 02).
 * All descriptions use the "QA-" prefix.
 */
import type { ExpenseInput } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/* ---------- 1. Unsaved form input survives closing/reopening the form ---------- */

export const FORM_TOGGLE_KEEPS_UNSAVED_INPUT_SCENARIO = {
  id: 'form-toggle-keeps-unsaved-input',
  purpose: 'closing the form with "Add Expense" (without Save) does not clear typed values; reopening shows them and no row is created',
  typed: { description: 'QA-Unsaved', amount: '33.30', category: 'Health', date: '2026-02-20' } as ExpenseInput,
  expectedAfterReopen: { description: 'QA-Unsaved', amount: '33.30', category: 'Health', date: '2026-02-20' },
  /** Month visible while typing; nothing was posted so counts stay at baseline */
  expectedFooterWhileViewingMar: { count: BASELINE.count, total: BASELINE.total },
  note: 'Derived from source (showForm is a plain toggle); not run.',
};

export const FORM_REJECTED_KEEPS_FORM_OPEN_SCENARIO = {
  id: 'form-rejected-save-keeps-form-and-values',
  purpose: 'Save with empty description is a no-op: the form stays open, the amount stays typed and no row is added',
  typed: { description: '', amount: '25.00', category: 'Food', date: '2026-03-15' } as ExpenseInput,
  expectedAfterSave: { formOpen: true, amount: '25.00', count: BASELINE.count, total: BASELINE.total },
  note: 'Existing INVALID_INPUT_SCENARIOS only assert that nothing is posted, not that the form stays open with values kept. Not run.',
};

/* ---------- 2. A new expense shows up in the Dashboard ---------- */

export const DASHBOARD_REFLECTS_NEW_EXPENSE_SCENARIO = {
  id: 'dashboard-reflects-added-expense',
  purpose: 'a row added in Expenses (March) changes the Dashboard KPIs and is first in Recent Transactions',
  input: { description: 'QA-DashRow', amount: '100.00', category: 'Shopping', date: '2026-03-31' } as ExpenseInput,
  /** Dashboard values for March after adding the row (baseline + row) */
  expected: {
    totalSpent: BASELINE.total + 100,
    transactionsKpi: BASELINE.count + 1,
    firstRecentTransaction: 'QA-DashRow',
    recentTransactionAmountText: '-$100.00',
  },
  note: 'Assumes Math.random stub so seeded rows are dated day 01 (see header); with real random data only the KPI deltas (+$100.00, +1) are safe.',
};

export const DASHBOARD_OTHER_MONTH_UNAFFECTED_SCENARIO = {
  id: 'dashboard-other-month-unaffected',
  purpose: 'a January row changes January Dashboard KPIs only; March KPIs stay at baseline',
  input: { description: 'QA-JanDash', amount: '40.00', category: 'Food', date: '2026-01-20' } as ExpenseInput,
  expected: {
    Jan: { totalSpent: BASELINE.total + 40, transactionsKpi: BASELINE.count + 1 },
    Mar: { totalSpent: BASELINE.total, transactionsKpi: BASELINE.count },
  },
};

/* ---------- 3. Month selection is global, not per tab ---------- */

export const MONTH_SHARED_ACROSS_TABS_SCENARIO = {
  id: 'month-shared-expenses-dashboard-header',
  purpose: 'clicking Feb in Expenses updates the top-bar label and the Dashboard month',
  clickInExpenses: 'Feb' as Month,
  expectedHeaderText: 'February 2026',
  expectedDashboardMonthSelected: 'Feb' as Month,
  /** Row added in Feb (via its explicit date) must then be counted in the Dashboard "Transactions" KPI */
  input: { description: 'QA-FebShared', amount: '12.00', category: 'Food', date: '2026-02-12' } as ExpenseInput,
  expectedDashboardFeb: { totalSpent: BASELINE.total + 12, transactionsKpi: BASELINE.count + 1 },
};

/* ---------- 4. Data lifecycle: sign out discards added expenses ---------- */

export const SIGN_OUT_RESETS_EXPENSES_SCENARIO = {
  id: 'sign-out-discards-added-expenses-and-month',
  purpose: 'after Sign Out and logging in again, added rows are gone and the selected month is back to March',
  input: { description: 'QA-LostOnLogout', amount: '55.00', category: 'Transport', date: '2026-02-09' } as ExpenseInput,
  monthBeforeSignOut: 'Feb' as Month,
  expectedAfterRelogin: {
    month: 'Mar' as Month,
    headerText: 'March 2026',
    /** Searching "QA-LostOnLogout" in Feb after relogin must find nothing */
    searchInFeb: { query: 'QA-LostOnLogout', count: 0, total: 0 },
    marchFooter: { count: BASELINE.count, total: BASELINE.total },
  },
  note: 'Derived from reducer LOGOUT (initialState + regenerated transactions). Login uses demo / demo123 per existing helpers. Not run.',
};
