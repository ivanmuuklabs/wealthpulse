/**
 * Datasets for how added expenses drive the DERIVED figures on the Charts
 * (DashboardTab) and Budgets tabs. Not in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts, expensesStateInteractionScenarios.ts or
 * expensesTabLifecycleScenarios.ts. (Dashboard Total Spent / Transactions /
 * Recent after an add is in the PR #154 dataset and is not repeated here.)
 *
 * Data only: no spec consumes this file. Not executed. Expectations are derived
 * from reading DashboardTab, BudgetsTab, getMonthTransactions and fmt in
 * src/App.jsx (main):
 *  - MONTHLY_INCOME = 6500; Net Savings = 6500 - month total (can be negative);
 *    fmt() renders negatives as "-$82.00".
 *  - "Total Spent" sub-text: `${change >= 0 ? "↑" : "↓"} ${abs(change).toFixed(1)}% vs last month`
 *    where change = (total - prevTotal) / prevTotal * 100, and 0 when prevTotal is 0
 *    (so January always shows "↑ 0.0%").
 *  - "Net Savings" sub-text is only rendered for Feb/Mar:
 *    `${net >= prevNet ? "↑" : "↓"} ${fmt(abs(net - prevNet))}`.
 *  - Budget Alerts: categories with spent/budget*100 strictly > 50, sorted by
 *    percentage desc, first 4 only. Row text is `${fmt(spent)} / ${fmt(budget)}`.
 *  - Budgets: Total Budget = sum of all budgets (not month dependent); Total Spent =
 *    month total; Remaining = Total Budget - Total Spent (negative allowed).
 *
 * Baseline (Math.random stubbed to 0, tests/helpers/expensesSetup.ts, not re-read
 * here): every month 15 rows / $1,382.00, so Net Savings = $5,118.00 and the only
 * alert is Housing ($1,200.00 / $2,000.00 = 60%). Entries with a `note` are
 * characterizations or unverified in a browser.
 */
import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

const INCOME = 6500;
const BASELINE_NET = INCOME - BASELINE.total; // 5118
const TOTAL_BUDGET = Object.values(BASELINE.budgets).reduce((s, v) => s + v, 0); // 4350

/** Adds are made with `date` set explicitly; view month is the month the KPIs are read in. */
interface DerivedBase {
  id: string;
  purpose: string;
  adds: ExpenseInput[];
  viewMonth: Month;
  note?: string;
}

/** Charts "Net Savings" and "Total Spent" when spending reaches/exceeds income. */
export interface NetSavingsScenario extends DerivedBase {
  expectedTotalSpent: string;
  expectedNetSavings: string;
  expectedSpentChangeText: string;
  expectedNetChangeText: string;
}

export const NET_SAVINGS_SCENARIOS: NetSavingsScenario[] = [
  {
    id: 'net-baseline',
    purpose: 'seeded March: Net Savings = 6500 - 1382; no change vs Feb (identical seeds)',
    adds: [],
    viewMonth: 'Mar',
    expectedTotalSpent: '$1,382.00',
    expectedNetSavings: '$5,118.00',
    expectedSpentChangeText: '↑ 0.0% vs last month',
    expectedNetChangeText: '↑ $0.00',
  },
  {
    id: 'net-exactly-zero',
    purpose: 'spending exactly equals income: Net Savings is $0.00 (not negative)',
    adds: [{ description: 'QA-ToIncome', amount: String(BASELINE_NET.toFixed(2)), category: 'Housing', date: '2026-03-10' }],
    viewMonth: 'Mar',
    expectedTotalSpent: '$6,500.00',
    expectedNetSavings: '$0.00',
    expectedSpentChangeText: '↑ 370.3% vs last month',
    expectedNetChangeText: '↓ $5,118.00',
  },
  {
    id: 'net-negative',
    purpose: 'spending above income: Net Savings goes negative and is shown with a minus sign',
    adds: [{ description: 'QA-OverIncome', amount: '5200.00', category: 'Housing', date: '2026-03-10' }],
    viewMonth: 'Mar',
    expectedTotalSpent: '$6,582.00',
    expectedNetSavings: '-$82.00',
    expectedSpentChangeText: '↑ 376.3% vs last month',
    expectedNetChangeText: '↓ $5,200.00',
    note: 'Negative formatting comes from Intl.NumberFormat en-US; unverified in a browser.',
  },
];

/** Charts "Total Spent" percentage vs the previous month. */
export interface SpentVsLastMonthScenario extends DerivedBase {
  expectedTotalSpent: string;
  expectedSpentChangeText: string;
  /** null = the Net Savings sub-text is not rendered (January). */
  expectedNetChangeText: string | null;
}

export const SPENT_VS_LAST_MONTH_SCENARIOS: SpentVsLastMonthScenario[] = [
  {
    id: 'svl-mar-up-10pct',
    purpose: 'a $138.20 add in March raises March vs Feb by exactly 10.0% and lowers Net Savings by $138.20',
    adds: [{ description: 'QA-MarUp', amount: '138.20', category: 'Food', date: '2026-03-10' }],
    viewMonth: 'Mar',
    expectedTotalSpent: '$1,520.20',
    expectedSpentChangeText: '↑ 10.0% vs last month',
    expectedNetChangeText: '↓ $138.20',
  },
  {
    id: 'svl-feb-add-lowers-mar-change',
    purpose: 'a $138.20 add dated in February makes March LOWER than last month (1382 vs 1520.20 = -9.1%)',
    adds: [{ description: 'QA-FebUp', amount: '138.20', category: 'Food', date: '2026-02-10' }],
    viewMonth: 'Mar',
    expectedTotalSpent: '$1,382.00',
    expectedSpentChangeText: '↓ 9.1% vs last month',
    expectedNetChangeText: '↑ $138.20',
  },
  {
    id: 'svl-feb-view-up-10pct',
    purpose: 'the same February add read in the Feb view: Feb vs Jan is +10.0%',
    adds: [{ description: 'QA-FebUp2', amount: '138.20', category: 'Food', date: '2026-02-10' }],
    viewMonth: 'Feb',
    expectedTotalSpent: '$1,520.20',
    expectedSpentChangeText: '↑ 10.0% vs last month',
    expectedNetChangeText: '↓ $138.20',
  },
  {
    id: 'svl-jan-no-previous',
    purpose: 'January has no previous month: always "↑ 0.0%" even after an add, and no Net Savings sub-text',
    adds: [{ description: 'QA-JanAdd', amount: '100.00', category: 'Food', date: '2026-01-10' }],
    viewMonth: 'Jan',
    expectedTotalSpent: '$1,482.00',
    expectedSpentChangeText: '↑ 0.0% vs last month',
    expectedNetChangeText: null,
    note: 'Characterization: a flat 0.0% in January is a division guard, not a measured change; desired display unconfirmed.',
  },
];

/** Charts "Budget Alerts" card (Mar view): strict > 50%, sorted desc, max 4. */
export interface BudgetAlertScenario extends DerivedBase {
  /** Alert rows top to bottom as `Category|spent / budget`. */
  expectedAlerts: string[];
  expectedAbsent: ExpenseCategory[];
}

export const BUDGET_ALERT_SCENARIOS: BudgetAlertScenario[] = [
  {
    id: 'alert-baseline',
    purpose: 'seeded March shows a single alert (Housing 60%)',
    adds: [],
    viewMonth: 'Mar',
    expectedAlerts: ['Housing|$1,200.00 / $2,000.00'],
    expectedAbsent: ['Food', 'Transport', 'Entertainment', 'Health', 'Utilities', 'Shopping', 'Subscriptions'],
  },
  {
    id: 'alert-exactly-50-hidden',
    purpose: 'Food at exactly 50.0% ($300 of $600) is NOT alerted (threshold is strictly > 50)',
    adds: [{ description: 'QA-Food50', amount: '284.00', category: 'Food', date: '2026-03-10' }],
    viewMonth: 'Mar',
    expectedAlerts: ['Housing|$1,200.00 / $2,000.00'],
    expectedAbsent: ['Food'],
  },
  {
    id: 'alert-just-over-50',
    purpose: 'one cent more ($300.01 of $600) makes Food appear, below Housing',
    adds: [{ description: 'QA-Food50p', amount: '284.01', category: 'Food', date: '2026-03-10' }],
    viewMonth: 'Mar',
    expectedAlerts: ['Housing|$1,200.00 / $2,000.00', 'Food|$300.01 / $600.00'],
    expectedAbsent: [],
  },
  {
    id: 'alert-reorders-by-percent',
    purpose: 'a category pushed over budget (110%) moves above Housing (60%)',
    adds: [{ description: 'QA-EntOver', amount: '200.00', category: 'Entertainment', date: '2026-03-10' }],
    viewMonth: 'Mar',
    expectedAlerts: ['Entertainment|$220.00 / $200.00', 'Housing|$1,200.00 / $2,000.00'],
    expectedAbsent: [],
  },
  {
    id: 'alert-capped-at-four',
    purpose: 'six categories above 50%: only the top 4 by percentage are shown (Food 52.7% and Utilities 52.5% are cut)',
    adds: [
      { description: 'QA-CapFood', amount: '300.00', category: 'Food', date: '2026-03-10' },
      { description: 'QA-CapTransport', amount: '160.00', category: 'Transport', date: '2026-03-10' },
      { description: 'QA-CapEnt', amount: '95.00', category: 'Entertainment', date: '2026-03-10' },
      { description: 'QA-CapHealth', amount: '135.00', category: 'Health', date: '2026-03-10' },
      { description: 'QA-CapUtil', amount: '150.00', category: 'Utilities', date: '2026-03-10' },
    ],
    viewMonth: 'Mar',
    // Housing 60%, Entertainment 57.5%, Transport 56.7%, Health 55%; Food 52.7% and Utilities 52.5% hidden.
    expectedAlerts: [
      'Housing|$1,200.00 / $2,000.00',
      'Entertainment|$115.00 / $200.00',
      'Transport|$170.00 / $300.00',
      'Health|$165.00 / $300.00',
    ],
    expectedAbsent: ['Food', 'Utilities'],
    note: 'Category names also appear elsewhere on the page; scope assertions to the Budget Alerts card.',
  },
  {
    id: 'alert-month-scoped',
    purpose: 'a Feb-dated Food add that crosses 50% alerts in Feb but not in Mar',
    adds: [{ description: 'QA-FebFood', amount: '300.00', category: 'Food', date: '2026-02-10' }],
    viewMonth: 'Mar',
    expectedAlerts: ['Housing|$1,200.00 / $2,000.00'],
    expectedAbsent: ['Food'],
    note: 'Re-read in Feb the alerts are Housing then Food ($316.00 / $600.00).',
  },
];

/** Budgets tab "Total Budget / Total Spent / Remaining" and the per-category card. */
export interface BudgetTotalsScenario extends DerivedBase {
  expectedTotalBudget: string;
  expectedTotalSpent: string;
  expectedRemaining: string;
  /** Per-category card text when the add targets one category. */
  expectedCard?: { category: ExpenseCategory; ofText: string; percent: string; leftOrOver: string };
}

export const BUDGET_TOTALS_SCENARIOS: BudgetTotalsScenario[] = [
  {
    id: 'bt-baseline',
    purpose: 'seeded March: 4,350 budget, 1,382 spent, 2,968 remaining',
    adds: [],
    viewMonth: 'Mar',
    expectedTotalBudget: '$4,350.00',
    expectedTotalSpent: '$1,382.00',
    expectedRemaining: '$2,968.00',
  },
  {
    id: 'bt-exactly-spent',
    purpose: 'spending the whole remaining budget leaves Remaining at $0.00',
    adds: [{ description: 'QA-UseAll', amount: String((TOTAL_BUDGET - BASELINE.total).toFixed(2)), category: 'Housing', date: '2026-03-10' }],
    viewMonth: 'Mar',
    expectedTotalBudget: '$4,350.00',
    expectedTotalSpent: '$4,350.00',
    expectedRemaining: '$0.00',
    expectedCard: { category: 'Housing', ofText: '$4,168.00 of $2,000.00', percent: '208%', leftOrOver: '$2,168.00 over' },
  },
  {
    id: 'bt-over-total',
    purpose: 'spending above the total budget makes Remaining negative; the Housing card shows the overage',
    adds: [{ description: 'QA-OverAll', amount: '3000.00', category: 'Housing', date: '2026-03-10' }],
    viewMonth: 'Mar',
    expectedTotalBudget: '$4,350.00',
    expectedTotalSpent: '$4,382.00',
    expectedRemaining: '-$32.00',
    expectedCard: { category: 'Housing', ofText: '$4,200.00 of $2,000.00', percent: '210%', leftOrOver: '$2,200.00 over' },
    note: 'Negative Remaining formatting from Intl.NumberFormat en-US; unverified in a browser.',
  },
  {
    id: 'bt-other-month-not-counted',
    purpose: 'a Feb-dated add does not change March Total Spent / Remaining',
    adds: [{ description: 'QA-FebBudget', amount: '500.00', category: 'Shopping', date: '2026-02-10' }],
    viewMonth: 'Mar',
    expectedTotalBudget: '$4,350.00',
    expectedTotalSpent: '$1,382.00',
    expectedRemaining: '$2,968.00',
  },
];
