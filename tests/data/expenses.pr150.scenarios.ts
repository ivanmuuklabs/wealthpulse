import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Expenses datasets following PR #150 (negative tests for PR #108). Data only: no browser logic.
 *
 * Complements expenses.scenarios.ts, expenses.critical.scenarios.ts and
 * expenses.followup.scenarios.ts. Targets combinations those do not exercise:
 *   - a posting in another period while a category filter is active, then switching period;
 *   - search AND category filter over a freshly posted line (existing specs only combine them on seed lines);
 *   - cumulative budget progression (percentage / "left" wording) below the budget.
 *
 * Inputs avoid values already used by the existing datasets and specs
 * (e.g. 7.77, 37.45, 17.40, 179.99, 180, 180.01, 100, 200, 33.33, 250, 75).
 *
 * Baseline: openExpensesSeeded (Math.random = 0): every month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, all dated the 1st.
 * Entertainment is seeded at 20.00 against a 200.00 budget.
 *
 * `verified: false` = derived from seed arithmetic / existing assertions only; nothing
 * here has been executed. Confirm on first run before asserting.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface FilterThenPeriodCase {
  title: string;
  /** Category filter applied BEFORE posting (in March, the default period). */
  activeFilter: Category;
  posting: { description: string; amount: string; category: Category; date: string };
  /** Period switched to after posting. */
  periodAfter: Month;
  /** Rows / footer total expected under the filter in periodAfter. */
  expectedRows: number;
  expectedTotal: number;
  /** Rows / total that the March view must keep under the same filter. */
  marchRows: number;
  marchTotal: number;
  verified: boolean;
}

/** Posting dated in another month while a filter is on: it must show up in that month under the persisted filter, and not in March. */
export const FILTER_THEN_PERIOD_CASES: FilterThenPeriodCase[] = [
  {
    title: 'February Health posting appears under the Health filter in Feb only',
    activeFilter: 'Health',
    posting: { description: 'Feb health checkup', amount: '28.60', category: 'Health', date: '2026-02-12' },
    periodAfter: 'Feb',
    expectedRows: SEED.byCategory.Health.count + 1,
    expectedTotal: round2(SEED.byCategory.Health.total + 28.6),
    marchRows: SEED.byCategory.Health.count,
    marchTotal: SEED.byCategory.Health.total,
    verified: false,
  },
  {
    title: 'January Utilities posting appears under the Utilities filter in Jan only',
    activeFilter: 'Utilities',
    posting: { description: 'Jan water bill', amount: '48.15', category: 'Utilities', date: '2026-01-09' },
    periodAfter: 'Jan',
    expectedRows: SEED.byCategory.Utilities.count + 1,
    expectedTotal: round2(SEED.byCategory.Utilities.total + 48.15),
    marchRows: SEED.byCategory.Utilities.count,
    marchTotal: SEED.byCategory.Utilities.total,
    verified: false,
  },
];

export interface FilteredSearchOfPostingCase {
  title: string;
  posting: { description: string; amount: string; category: Category };
  /** Search term unique to the posted line. */
  term: string;
  /** Category filter under which the term must be found. */
  matchingFilter: Category;
  /** Category filter under which the same term must find nothing. */
  otherFilter: Category;
  verified: boolean;
}

/** Search AND filter over a freshly posted line: found under its own category, absent under another. */
export const FILTERED_SEARCH_OF_POSTING_CASES: FilteredSearchOfPostingCase[] = [
  {
    title: 'unique term is found under its own category and not under another',
    posting: { description: 'Zephyr gym pass', amount: '31.45', category: 'Health' },
    term: 'zephyr',
    matchingFilter: 'Health',
    otherFilter: 'Shopping',
    verified: false,
  },
  {
    title: 'unique term in a single-line category is not found under Housing',
    posting: { description: 'Quokka streaming bundle', amount: '12.34', category: 'Subscriptions' },
    term: 'QUOKKA',
    matchingFilter: 'Subscriptions',
    otherFilter: 'Housing',
    verified: false,
  },
];

export interface BudgetProgressionCase {
  title: string;
  category: 'Entertainment';
  description: string;
  amount: string;
  /** Spend after posting (seed 20.00 + amount) on a 200.00 budget. */
  expectedSpendText: string;
  expectedPercentText: string;
  expectedLeftText: string;
  /** Text that must NOT appear on the card (over-budget wording). */
  forbiddenText: string;
  verified: boolean;
}

/** Below-budget progression: percentage and "left" wording, never the over-budget wording. */
export const BUDGET_PROGRESSION_CASES: BudgetProgressionCase[] = [
  {
    title: 'three quarters of the budget',
    category: 'Entertainment',
    description: 'Budget progression 75',
    amount: '130',
    expectedSpendText: '$150.00 of $200.00',
    expectedPercentText: '75%',
    expectedLeftText: '$50.00 left',
    forbiddenText: ' over',
    verified: false,
  },
  {
    title: 'ninety-five percent of the budget',
    category: 'Entertainment',
    description: 'Budget progression 95',
    amount: '170',
    expectedSpendText: '$190.00 of $200.00',
    expectedPercentText: '95%',
    expectedLeftText: '$10.00 left',
    forbiddenText: ' over',
    verified: false,
  },
];
