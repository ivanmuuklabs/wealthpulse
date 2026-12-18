/**
 * Datasets for Expenses scenarios NOT in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts, expensesSearchEdgeScenarios.ts or
 * expensesFormStateScenarios.ts:
 *  - Dashboard "Recent Transactions" is capped at 8 rows
 *  - Dashboard "vs last month" delta and Net Savings delta react to a row added
 *    in the PREVIOUS month
 *  - January has no previous month (delta fixed at 0)
 *  - a row added in one month leaves the other month's Budgets card untouched
 *  - a row added while a sort is active lands in sorted position (sort persists)
 *
 * Data only: no spec consumes this file. Not executed. Expectations are derived
 * from reading DashboardTab, BudgetsTab, ExpensesTab and the reducer in src/App.jsx (main):
 *  - Dashboard: monthTxns.slice(0, 8); spentChange = (total - prev) / prev * 100 with
 *    prev = 0 for Jan => 0; sub text `${change >= 0 ? "↑" : "↓"} ${abs.toFixed(1)}% vs last month`.
 *  - Net Savings = 6500 - total; sub (month > Jan) = `${net >= prevNet ? "↑" : "↓"} ${fmt(|net - prevNet|)}`;
 *    no sub for Jan.
 *  - Budgets: spend per category is scoped to the selected month; budget limits are global.
 *  - ExpensesTab sortBy/sortDir are state that handleAdd does not touch.
 *  - ADD_TRANSACTION prepends then stable-sorts by date desc: among equal dates newest-added first.
 *
 * Baseline assumes Math.random stubbed to 0 (tests/helpers/expensesSetup.ts): every month
 * holds 15 rows / $1,382.00 and, because the seeded day is floor(0 * days) + 1, every seeded
 * row is dated the 1st of its month. Seeded Housing is $1,200.00 of a $2,000.00 budget.
 * Entries with a `note` are unverified in a browser.
 */
import type { ExpenseInput } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/** Nine rows on the latest March date: the Dashboard lists only the 8 most recent. */
export const DASH_RECENT_CAP_SCENARIO = {
  id: 'dash-recent-capped-at-eight',
  month: 'Mar' as Month,
  add: Array.from({ length: 9 }, (_, i): ExpenseInput => ({
    description: `QA-Recent ${i + 1}`,
    amount: '1.00',
    category: 'Food',
    date: '2026-03-31',
  })),
  /** Added in order 1..9; ties keep newest-added first, so 9..2 are shown. */
  expectRecentVisible: [9, 8, 7, 6, 5, 4, 3, 2].map((n) => `QA-Recent ${n}`),
  expectRecentHidden: ['QA-Recent 1'],
  expectedRecentRowCount: 8,
  expectedTransactionsKpi: BASELINE.count + 9, // 24
  expectedTotalSpent: BASELINE.total + 9, // $1,391.00
  note: 'Relies on stable sort + prepend for the tie order and on no seeded row dated 2026-03-31 (true with Math.random = 0). Unverified in a browser. The Expenses ledger (no cap) should still list all 9.',
};

export interface DashDeltaScenario {
  id: string;
  purpose: string;
  /** Row added (via the Expenses tab) before opening the Dashboard. */
  add: ExpenseInput;
  /** Month shown on the Dashboard afterwards. */
  dashboardMonth: Month;
  expectedTotalSpent: string;
  expectedTotalSpentSub: string;
  expectedNetSavings: string;
  /** null = the card has no sub line. */
  expectedNetSavingsSub: string | null;
  note?: string;
}

export const DASH_DELTA_SCENARIOS: DashDeltaScenario[] = [
  {
    id: 'dash-delta-prev-month-row',
    purpose: 'a $138.20 row in Feb makes March spend 9.1% LOWER than last month and net savings $138.20 higher',
    add: { description: 'QA-PrevMonth', amount: '138.20', category: 'Shopping', date: '2026-02-10' },
    dashboardMonth: 'Mar',
    expectedTotalSpent: '$1,382.00', // Mar unchanged
    expectedTotalSpentSub: '↓ 9.1% vs last month', // (1382 - 1520.20) / 1520.20 = -9.09%
    expectedNetSavings: '$5,118.00',
    expectedNetSavingsSub: '↑ $138.20', // 5118.00 vs Feb 4979.80
    note: 'Unverified in a browser; the sub text is matched as rendered, including the arrow glyph.',
  },
  {
    id: 'dash-delta-same-month-row',
    purpose: 'a $100.00 row in Mar makes March spend 7.2% HIGHER than last month and net savings $100.00 lower',
    add: { description: 'QA-SameMonth', amount: '100.00', category: 'Food', date: '2026-03-10' },
    dashboardMonth: 'Mar',
    expectedTotalSpent: '$1,482.00',
    expectedTotalSpentSub: '↑ 7.2% vs last month', // 100 / 1382 = 7.236%
    expectedNetSavings: '$5,018.00',
    expectedNetSavingsSub: '↓ $100.00',
  },
  {
    id: 'dash-delta-jan-no-previous',
    purpose: 'January has no previous month: delta is fixed at 0.0% and Net Savings shows no comparison line',
    add: { description: 'QA-JanDelta', amount: '50.00', category: 'Food', date: '2026-01-10' },
    dashboardMonth: 'Jan',
    expectedTotalSpent: '$1,432.00',
    expectedTotalSpentSub: '↑ 0.0% vs last month',
    expectedNetSavings: '$5,068.00',
    expectedNetSavingsSub: null,
    note: 'Characterization of current behaviour (prev = 0 => change 0, shown with an up arrow); desired wording unconfirmed.',
  },
];

/** A row booked in one month must not change another month's Budgets card. */
export const BUDGET_MONTH_ISOLATION_SCENARIO = {
  id: 'budget-row-isolated-to-its-month',
  add: { description: 'QA-FebRent', amount: '500.00', category: 'Housing', date: '2026-02-10' } as ExpenseInput,
  category: 'Housing' as const,
  feb: { card: '$1,700.00 of $2,000.00', percent: '85%', left: '$300.00 left', totalSpentKpi: '$1,882.00' },
  mar: { card: '$1,200.00 of $2,000.00', percent: '60%', left: '$800.00 left', totalSpentKpi: '$1,382.00' },
  jan: { card: '$1,200.00 of $2,000.00', percent: '60%', left: '$800.00 left', totalSpentKpi: '$1,382.00' },
  note: 'Seeded Housing = $1,200.00 with Math.random = 0 (BASELINE). Budget limit itself is global and unchanged. Unverified in a browser.',
};

/** Sort set BEFORE a row is added must still apply to the new row. */
export interface AddUnderSortScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  search: string;
  column: 'Amount';
  clicks: 1 | 2;
  /** Added after the sort is active. */
  add: ExpenseInput;
  expectedOrder: string[];
  note?: string;
}

export const ADD_UNDER_SORT_SCENARIOS: AddUnderSortScenario[] = [
  {
    id: 'add-under-amount-desc',
    purpose: 'Amount desc is active; a mid-sized new row is inserted between the existing rows, not at the top',
    seed: [
      { description: 'QA-Sort Big', amount: '5000.00', category: 'Shopping', date: '2026-03-10' },
      { description: 'QA-Sort Small', amount: '1.00', category: 'Food', date: '2026-03-11' },
    ],
    search: 'QA-Sort',
    column: 'Amount',
    clicks: 1,
    add: { description: 'QA-Sort Mid', amount: '300.00', category: 'Food', date: '2026-03-12' },
    expectedOrder: ['QA-Sort Big', 'QA-Sort Mid', 'QA-Sort Small'],
    note: 'Would fail if adding a row reset the sort to date desc (which would put QA-Sort Mid first). Unverified in a browser.',
  },
  {
    id: 'add-under-amount-asc',
    purpose: 'Amount asc is active; a mid-sized new row is inserted between the existing rows',
    seed: [
      { description: 'QA-Sort Big', amount: '5000.00', category: 'Shopping', date: '2026-03-10' },
      { description: 'QA-Sort Small', amount: '1.00', category: 'Food', date: '2026-03-11' },
    ],
    search: 'QA-Sort',
    column: 'Amount',
    clicks: 2,
    add: { description: 'QA-Sort Mid', amount: '300.00', category: 'Food', date: '2026-03-12' },
    expectedOrder: ['QA-Sort Small', 'QA-Sort Mid', 'QA-Sort Big'],
  },
];
