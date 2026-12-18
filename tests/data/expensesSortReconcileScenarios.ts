import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Additional Expenses datasets generated after PR #92. Data only: no spec
 * consumes this file yet. Complements expensesScenarios.ts and
 * expensesFilterScenarios.ts (PR #92).
 *
 * Seeded figures assume tests/helpers/expensesSetup.ts (Math.random stubbed to 0):
 * 15 lines / $1,382.00 per month, all dated the 1st, monthly income $6,500
 * (SEED.monthlyIncome). Existing specs cover sorting on the seeded ledger
 * (expenses.sorting.spec.ts) and reconciliation after a single posting
 * (expenses.reconciliation.spec.ts); these datasets add extreme/boundary
 * postings to those checks. Not executed or type-checked.
 */

const MONTHLY_INCOME = 6500;

export interface SortAfterPostingScenario {
  id: string;
  purpose: string;
  postings: ExpenseInput[];
  column: 'Amount' | 'Date';
  /** Number of header clicks on the column before asserting (Date starts newest-first, Amount starts unsorted). */
  clicks: number;
  /** Expected text of the first / last visible cell of the sorted column. */
  expectedFirst: string;
  expectedLast: string;
  note?: string;
}

/** Extreme postings must land at the correct end of each sort order. */
export const SORT_AFTER_POSTING_SCENARIOS: SortAfterPostingScenario[] = [
  {
    id: 'sort-amount-desc-huge',
    purpose: 'a very large posting becomes the first row on Amount (largest first)',
    postings: [{ description: 'Huge invoice', amount: '9999999.99' }],
    column: 'Amount', clicks: 1,
    expectedFirst: '-$9,999,999.99', expectedLast: '-$5.00',
  },
  {
    id: 'sort-amount-asc-min-cent',
    purpose: 'a one-cent posting becomes the first row on the second Amount click (smallest first)',
    postings: [{ description: 'Min cent', amount: '0.01' }],
    column: 'Amount', clicks: 2,
    expectedFirst: '-$0.01', expectedLast: '-$1,200.00',
  },
  {
    id: 'sort-date-oldest-first-edges',
    purpose: 'month-end posting is last, month-start (seeded 2026-03-01) is first when sorted oldest first',
    postings: [
      { description: 'Month end', amount: '10', date: '2026-03-31' },
      { description: 'Mid month', amount: '10', date: '2026-03-15' },
    ],
    column: 'Date', clicks: 1,
    expectedFirst: '2026-03-01', expectedLast: '2026-03-31',
  },
  {
    id: 'sort-date-newest-first-default',
    purpose: 'default order is newest first: a month-end posting is on top without any click',
    postings: [{ description: 'Month end', amount: '10', date: '2026-03-31' }],
    column: 'Date', clicks: 0,
    expectedFirst: '2026-03-31', expectedLast: '2026-03-01',
  },
  {
    id: 'sort-amount-tie-with-rent',
    purpose: 'a posting equal to the rent amount ties for first place; both rows must be listed',
    postings: [{ description: 'Second rent', amount: '1200', category: 'Housing' }],
    column: 'Amount', clicks: 1,
    expectedFirst: '-$1,200.00', expectedLast: '-$5.00',
    note: 'Order between the two $1,200.00 rows is unverified; assert on the cell text and the row count (16), not on which description comes first.',
  },
];

export interface CrossPeriodIsolationScenario {
  id: string;
  purpose: string;
  posting: ExpenseInput & { date: string };
  postedMonth: 'Jan' | 'Feb' | 'Mar';
  /** Footer total / row count expected in each month after the posting. */
  expected: Record<'Jan' | 'Feb' | 'Mar', { count: number; total: number }>;
}

const seeded = { count: BASELINE.count, total: BASELINE.total };

/** A posting must change only its own month (other months stay at baseline). */
export const CROSS_PERIOD_ISOLATION_SCENARIOS: CrossPeriodIsolationScenario[] = [
  {
    id: 'iso-jan-only',
    purpose: 'a January posting leaves February and March untouched',
    posting: { description: 'Jan only', amount: '100', date: '2026-01-20' },
    postedMonth: 'Jan',
    expected: { Jan: { count: BASELINE.count + 1, total: BASELINE.total + 100 }, Feb: seeded, Mar: seeded },
  },
  {
    id: 'iso-feb-only',
    purpose: 'a February posting leaves January and March untouched',
    posting: { description: 'Feb only', amount: '100', date: '2026-02-20' },
    postedMonth: 'Feb',
    expected: { Jan: seeded, Feb: { count: BASELINE.count + 1, total: BASELINE.total + 100 }, Mar: seeded },
  },
  {
    id: 'iso-mar-last-day',
    purpose: 'a March 31 posting stays in March (cut-off day) and does not leak into other months',
    posting: { description: 'Mar last day', amount: '100', date: '2026-03-31' },
    postedMonth: 'Mar',
    expected: { Jan: seeded, Feb: seeded, Mar: { count: BASELINE.count + 1, total: BASELINE.total + 100 } },
  },
];

export interface CrossTabReconciliationScenario {
  id: string;
  purpose: string;
  posting: ExpenseInput & { category: ExpenseCategory };
  /** Expected March figures on Charts / Budgets after the posting (default period). */
  expectedChartsTotalSpent: number;
  expectedChartsTransactions: number;
  expectedNetSavings: number;
  expectedCategorySpent: number;
  expectedCategoryBudget: number;
  note?: string;
}

function crossTab(
  id: string,
  purpose: string,
  category: ExpenseCategory,
  amount: number,
  note?: string,
): CrossTabReconciliationScenario {
  return {
    id,
    purpose,
    posting: { description: `${category} ${id}`, amount: amount.toFixed(2), category },
    expectedChartsTotalSpent: BASELINE.total + amount,
    expectedChartsTransactions: BASELINE.count + 1,
    expectedNetSavings: MONTHLY_INCOME - (BASELINE.total + amount),
    expectedCategorySpent: BASELINE.seededByCategory[category] + amount,
    expectedCategoryBudget: BASELINE.budgets[category],
    note,
  };
}

/** Postings of awkward magnitude must reconcile to the cent across Expenses, Charts and Budgets. */
export const CROSS_TAB_RECONCILIATION_SCENARIOS: CrossTabReconciliationScenario[] = [
  crossTab('xt-one-cent', 'smallest posting is visible on Charts and Budgets', 'Food', 0.01),
  crossTab('xt-odd-cents', 'non-round amount keeps cent precision across tabs', 'Transport', 33.33),
  crossTab(
    'xt-net-savings-negative',
    'a posting larger than the remaining income drives Net Savings below zero',
    'Shopping',
    6000,
    'Net Savings formatting for negative values (sign/placement) is unverified; assert the number via usd() only after confirming the app output.',
  ),
];
