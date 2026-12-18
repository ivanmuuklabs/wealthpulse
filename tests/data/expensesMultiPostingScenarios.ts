import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';
import type { SortAfterPostingScenario } from './expensesSortReconcileScenarios';

/**
 * Additional Expenses datasets generated after PR #138. Data only: no spec
 * consumes this file yet. Complements expensesSortReconcileScenarios.ts (PR #107)
 * by combining SEVERAL postings in one scenario, which the single-posting
 * datasets do not cover.
 *
 * Seeded figures assume tests/helpers/expensesSetup.ts (Math.random stubbed to 0):
 * 15 lines / $1,382.00 per month, all dated the 1st, monthly income $6,500.
 * Not executed or type-checked. Entries with a `note` rely on unverified behaviour.
 */

const MONTHLY_INCOME = 6500;

/** Rounds to cents so expected values never carry float noise (e.g. 1382 + 0.1 + 0.2). */
const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * Sort with two extreme postings at once. Same shape as SortAfterPostingScenario,
 * so the spec loop from PR #138 can consume it unchanged.
 * Amount: first click = largest first; second click = smallest first.
 * Date: default order is newest first; one click = oldest first.
 */
export const SORT_MULTI_POSTING_SCENARIOS: SortAfterPostingScenario[] = [
  {
    id: 'sort-amount-desc-huge-and-min',
    purpose: 'with both a huge and a one-cent posting, huge is first and one-cent is last (largest first)',
    postings: [
      { description: 'Huge invoice', amount: '9999999.99' },
      { description: 'Min cent', amount: '0.01' },
    ],
    column: 'Amount', clicks: 1,
    expectedFirst: '-$9,999,999.99', expectedLast: '-$0.01',
  },
  {
    id: 'sort-amount-asc-huge-and-min',
    purpose: 'with both extremes posted, the second click flips them: one-cent first, huge last',
    postings: [
      { description: 'Huge invoice', amount: '9999999.99' },
      { description: 'Min cent', amount: '0.01' },
    ],
    column: 'Amount', clicks: 2,
    expectedFirst: '-$0.01', expectedLast: '-$9,999,999.99',
  },
  {
    id: 'sort-date-default-both-edges',
    purpose: 'default newest-first order keeps 2026-03-31 on top and the seeded 2026-03-01 at the bottom with mid-month postings between',
    postings: [
      { description: 'Month end', amount: '10', date: '2026-03-31' },
      { description: 'Mid month', amount: '10', date: '2026-03-15' },
    ],
    column: 'Date', clicks: 0,
    expectedFirst: '2026-03-31', expectedLast: '2026-03-01',
  },
  {
    id: 'sort-date-oldest-first-after-day-two',
    purpose: 'a 2026-03-02 posting does not displace the seeded 2026-03-01 rows from the top when sorted oldest first',
    postings: [{ description: 'Second day', amount: '10', date: '2026-03-02' }],
    column: 'Date', clicks: 1,
    expectedFirst: '2026-03-01', expectedLast: '2026-03-02',
  },
];

export interface MultiPeriodIsolationScenario {
  id: string;
  purpose: string;
  postings: (ExpenseInput & { date: string })[];
  /** Footer total / row count expected in each month after all postings. */
  expected: Record<'Jan' | 'Feb' | 'Mar', { count: number; total: number }>;
  note?: string;
}

const seeded = { count: BASELINE.count, total: BASELINE.total };

/** Several postings across months: each month must account only for its own lines. */
export const MULTI_PERIOD_ISOLATION_SCENARIOS: MultiPeriodIsolationScenario[] = [
  {
    id: 'iso-month-boundary-jan31-feb01',
    purpose: 'Jan 31 and Feb 1 postings land on opposite sides of the month boundary',
    postings: [
      { description: 'Jan 31 edge', amount: '10.10', date: '2026-01-31' },
      { description: 'Feb 1 edge', amount: '20.20', date: '2026-02-01' },
    ],
    expected: {
      Jan: { count: BASELINE.count + 1, total: cents(BASELINE.total + 10.1) },
      Feb: { count: BASELINE.count + 1, total: cents(BASELINE.total + 20.2) },
      Mar: seeded,
    },
  },
  {
    id: 'iso-feb28-mar01',
    purpose: 'Feb 28 (non-leap last day) and Mar 1 postings do not leak into each other',
    postings: [
      { description: 'Feb 28 edge', amount: '30.30', date: '2026-02-28' },
      { description: 'Mar 1 edge', amount: '40.40', date: '2026-03-01' },
    ],
    expected: {
      Jan: seeded,
      Feb: { count: BASELINE.count + 1, total: cents(BASELINE.total + 30.3) },
      Mar: { count: BASELINE.count + 1, total: cents(BASELINE.total + 40.4) },
    },
  },
  {
    id: 'iso-all-three-months',
    purpose: 'one posting per month: every month grows by exactly one row and its own amount',
    postings: [
      { description: 'Jan one', amount: '1.11', date: '2026-01-10' },
      { description: 'Feb one', amount: '2.22', date: '2026-02-10' },
      { description: 'Mar one', amount: '3.33', date: '2026-03-10' },
    ],
    expected: {
      Jan: { count: BASELINE.count + 1, total: cents(BASELINE.total + 1.11) },
      Feb: { count: BASELINE.count + 1, total: cents(BASELINE.total + 2.22) },
      Mar: { count: BASELINE.count + 1, total: cents(BASELINE.total + 3.33) },
    },
    note: 'Month-switch behaviour after posting a non-current-month expense is unverified (see PR #138 limits).',
  },
  {
    id: 'iso-two-in-one-month',
    purpose: 'two postings in February add up in February only',
    postings: [
      { description: 'Feb A', amount: '0.10', date: '2026-02-05' },
      { description: 'Feb B', amount: '0.20', date: '2026-02-25' },
    ],
    expected: {
      Jan: seeded,
      Feb: { count: BASELINE.count + 2, total: cents(BASELINE.total + 0.3) },
      Mar: seeded,
    },
  },
];

export interface MultiCrossTabScenario {
  id: string;
  purpose: string;
  postings: (ExpenseInput & { category: ExpenseCategory })[];
  expectedChartsTotalSpent: number;
  expectedChartsTransactions: number;
  expectedNetSavings: number;
  /** Per touched category: expected spent / budget on the Budgets card. */
  expectedCategories: { category: ExpenseCategory; spent: number; budget: number }[];
  note?: string;
}

function multiCrossTab(
  id: string,
  purpose: string,
  items: { category: ExpenseCategory; amount: number }[],
  note?: string,
): MultiCrossTabScenario {
  const added = items.reduce((s, i) => s + i.amount, 0);
  const total = cents(BASELINE.total + added);
  const categories = [...new Set(items.map((i) => i.category))];
  return {
    id,
    purpose,
    postings: items.map((i, n) => ({
      description: `${i.category} ${id} ${n + 1}`,
      amount: i.amount.toFixed(2),
      category: i.category,
    })),
    expectedChartsTotalSpent: total,
    expectedChartsTransactions: BASELINE.count + items.length,
    expectedNetSavings: cents(MONTHLY_INCOME - total),
    expectedCategories: categories.map((category) => ({
      category,
      spent: cents(
        BASELINE.seededByCategory[category] +
          items.filter((i) => i.category === category).reduce((s, i) => s + i.amount, 0),
      ),
      budget: BASELINE.budgets[category],
    })),
    note,
  };
}

/** Multiple awkward postings must reconcile to the cent across Expenses, Charts and Budgets (March, default period). */
export const MULTI_CROSS_TAB_SCENARIOS: MultiCrossTabScenario[] = [
  multiCrossTab('xt-float-trap-same-category', '0.10 + 0.20 in one category adds exactly 0.30', [
    { category: 'Food', amount: 0.1 },
    { category: 'Food', amount: 0.2 },
  ]),
  multiCrossTab('xt-two-categories-cents', 'cent amounts in two categories each reach their own Budgets card', [
    { category: 'Entertainment', amount: 0.99 },
    { category: 'Health', amount: 12.34 },
  ]),
  multiCrossTab('xt-housing-just-below-budget', 'Housing posting that stops $0.01 short of its budget', [
    { category: 'Housing', amount: 799.99 },
  ], 'Spent 1999.99 of 2000: boundary just below 100%. Over-budget/percent display on the card is unverified.'),
  multiCrossTab('xt-ten-dimes-one-category', 'ten $0.10 postings in Subscriptions add exactly $1.00 on every tab', 
    Array.from({ length: 10 }, () => ({ category: 'Subscriptions' as ExpenseCategory, amount: 0.1 })),
  ),
];
