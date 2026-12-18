/**
 * Datasets for Expenses behaviours NOT in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts, expensesStateInteractionScenarios.ts or
 * expensesFormSessionScenarios.ts: what a saved expense does OUTSIDE the
 * Expenses tab (Charts/Dashboard and Budgets) and date-field edge cases.
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading src/App.jsx (main):
 *  - transactions live in app state; DashboardTab and BudgetsTab derive from the
 *    same list via getMonthTransactions (`date.startsWith("2026-MM")`).
 *  - Dashboard: "Total Spent" = month sum, "Net Savings" = 6500 - Total Spent,
 *    "Transactions" = month row count, "Recent Transactions" = first 8 rows of the
 *    month (list is sorted by date desc on every add).
 *  - The Dashboard "% vs last month" of month N compares against month N-1, so a
 *    row added to month N-1 changes month N's comparison text.
 *  - Budgets: per-category spent/percent and "Total Spent" use the selected month.
 *  - The date <input> can be cleared: fDate becomes "" and handleAdd still posts
 *    (only description and amount are checked). Such a row matches no month.
 *
 * Expectations are DELTAS against the value read before the add, so they hold
 * whatever the seeded rows are. Use unique "QA-" descriptions for row checks.
 */
import type { ExpenseInput } from './expensesScenarios';

export type Month = 'Jan' | 'Feb' | 'Mar';

export interface CrossTabScenario {
  id: string;
  purpose: string;
  /** Row saved on the Expenses tab. */
  add: ExpenseInput & { category: NonNullable<ExpenseInput['category']>; date: string };
  /** Month in which the row counts; null = counts in no month. */
  countsIn: Month | null;
  /** Change vs the pre-add reading, for the month in `countsIn`. */
  delta: { totalSpent: number; netSavings: number; transactions: number; budgetCategorySpent: number };
  /** Months whose Dashboard/Budgets figures must NOT change. */
  unchangedIn: Month[];
  /** Month whose Dashboard "vs last month" comparison text changes (previous month got the row). */
  comparisonChangesIn?: Month;
  note?: string;
}

export const CROSS_TAB_SCENARIOS: CrossTabScenario[] = [
  {
    id: 'xtab-mar-food',
    purpose: 'March Food row raises March Dashboard total/count and Budgets Food spent; Jan and Feb untouched',
    add: { description: 'QA-XMarFood', amount: '40.00', category: 'Food', date: '2026-03-10' },
    countsIn: 'Mar',
    delta: { totalSpent: 40, netSavings: -40, transactions: 1, budgetCategorySpent: 40 },
    unchangedIn: ['Jan', 'Feb'],
  },
  {
    id: 'xtab-feb-health',
    purpose: 'February Health row moves only February figures; March must not change; March comparison text changes',
    add: { description: 'QA-XFebHealth', amount: '125.50', category: 'Health', date: '2026-02-14' },
    countsIn: 'Feb',
    delta: { totalSpent: 125.5, netSavings: -125.5, transactions: 1, budgetCategorySpent: 125.5 },
    unchangedIn: ['Jan', 'Mar'],
    comparisonChangesIn: 'Mar',
    note: 'Dashboard March "vs last month" uses February as previous month.',
  },
  {
    id: 'xtab-jan-edge-31',
    purpose: 'last day of January counts in January only (startsWith 2026-01), not in February',
    add: { description: 'QA-XJan31', amount: '15.00', category: 'Transport', date: '2026-01-31' },
    countsIn: 'Jan',
    delta: { totalSpent: 15, netSavings: -15, transactions: 1, budgetCategorySpent: 15 },
    unchangedIn: ['Feb', 'Mar'],
    comparisonChangesIn: 'Feb',
  },
  {
    id: 'xtab-float-cents',
    purpose: 'float-sensitive amount: Dashboard and Budgets totals move by exactly 0.30 in display',
    add: { description: 'QA-XCents', amount: '0.30', category: 'Subscriptions', date: '2026-03-12' },
    countsIn: 'Mar',
    delta: { totalSpent: 0.3, netSavings: -0.3, transactions: 1, budgetCategorySpent: 0.3 },
    unchangedIn: ['Jan', 'Feb'],
    note: 'Assert on the formatted currency delta, not on raw float arithmetic.',
  },
  {
    id: 'xtab-out-of-range-dec-2025',
    purpose: 'row dated 2025-12-31 is accepted but appears in no month: no Dashboard/Budgets figure changes (characterization)',
    add: { description: 'QA-XDec2025', amount: '60.00', category: 'Shopping', date: '2025-12-31' },
    countsIn: null,
    delta: { totalSpent: 0, netSavings: 0, transactions: 0, budgetCategorySpent: 0 },
    unchangedIn: ['Jan', 'Feb', 'Mar'],
    note: 'Silent data loss from the user view; desired policy (reject or warn) unconfirmed.',
  },
];

export interface EmptyDateScenario {
  id: string;
  purpose: string;
  /** Description/amount filled; the date input is CLEARED before saving. */
  add: { description: string; amount: string; category: 'Food' };
  /** Expected: form closes (save accepted) but the row is visible in no month. */
  formClosed: true;
  visibleInAnyMonth: false;
  /** Row counts of Jan/Feb/Mar unchanged. */
  monthRowCountChange: 0;
  note: string;
}

export const EMPTY_DATE_SCENARIO: EmptyDateScenario = {
  id: 'date-cleared-before-save',
  purpose: 'clearing the date input does not block the save (only description/amount are validated); the row then matches no month',
  add: { description: 'QA-NoDate', amount: '9.00', category: 'Food' },
  formClosed: true,
  visibleInAnyMonth: false,
  monthRowCountChange: 0,
  note: 'Characterization of current behaviour (handleAdd checks fDesc/fAmt only); desired policy unconfirmed. Unverified in-browser: depends on the date input reporting "" after fill("").',
};

export interface RecentTransactionsScenario {
  id: string;
  purpose: string;
  add: ExpenseInput & { category: NonNullable<ExpenseInput['category']>; date: string };
  /** Dashboard "Recent Transactions" shows at most 8 rows of the selected month. */
  recentLimit: 8;
  /** Position (0-based) of the new row in Recent Transactions. */
  expectedIndex: number;
  note?: string;
}

export const RECENT_TRANSACTIONS_SCENARIO: RecentTransactionsScenario = {
  id: 'recent-latest-date-first',
  purpose: 'a row dated 2026-03-31 (latest possible March date) is the first Recent Transactions entry on the Dashboard',
  add: { description: 'QA-XLatest', amount: '22.00', category: 'Entertainment', date: '2026-03-31' },
  recentLimit: 8,
  expectedIndex: 0,
  note: 'Seeded rows cannot be later than 2026-03-31; a seeded row on the same date could tie, so assert "is among the first rows" if the seed is not pinned.',
};
