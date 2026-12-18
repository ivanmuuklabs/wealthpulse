import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Fourth round of critical-scenario datasets for Expenses (follows PRs #100/#124/#160).
 * Data only: no browser logic, no spec consumes these yet.
 *
 * Complements expenses.scenarios.ts, expenses.critical.scenarios.ts and
 * expenses.critical.invalid-and-combined.ts. Values deliberately avoid inputs used there
 * (e.g. 0.10/0.20/0.30, 10.10/20.20/30.30, 77.77.., 86.40, 34.15, 120.05, 300.01/299.99,
 * 9999.99, 0.99, 3.100, 007.50, 1850.40, 23.75, 61.20, 89.99, 149.00, 112.35, 999.99, 14.99).
 *
 * Baseline: openExpensesSeeded (Math.random = 0): each month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, dated the 1st.
 * The form defaults to 2026-03-15 (Mar).
 *
 * `verified: false` = expectation derived from seed arithmetic / assumed app behaviour
 * only; confirm on first run before asserting it. Nothing here has been executed.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface RunningTotalStep {
  description: string;
  amount: string;
  category: Category;
  /** Expected row count of the March ledger after this posting. */
  expectedCount: number;
  /** Expected March ledger total after this posting (cumulative). */
  expectedTotal: number;
}

export interface RunningTotalSequence {
  title: string;
  steps: RunningTotalStep[];
  verified: boolean;
}

function buildSequence(
  title: string,
  postings: { description: string; amount: string; category: Category }[],
): RunningTotalSequence {
  let total = SEED.totalPerMonth as number;
  let count = SEED.transactionsPerMonth as number;
  return {
    title,
    verified: false,
    steps: postings.map((p) => {
      total = round2(total + Number(p.amount));
      count += 1;
      return { ...p, expectedCount: count, expectedTotal: total };
    }),
  };
}

/** Sequential postings: after EACH save the count and total must move cumulatively (catches stale-state / lost-update bugs). */
export const RUNNING_TOTAL_SEQUENCES: RunningTotalSequence[] = [
  buildSequence('three postings that sum to a round 20.00', [
    { description: 'Seq A1', amount: '3.33', category: 'Food' },
    { description: 'Seq A2', amount: '6.67', category: 'Transport' },
    { description: 'Seq A3', amount: '10.00', category: 'Health' },
  ]),
  buildSequence('five postings in one category accumulate in its filter', [
    { description: 'Seq B1', amount: '2.50', category: 'Food' },
    { description: 'Seq B2', amount: '7.50', category: 'Food' },
    { description: 'Seq B3', amount: '12.25', category: 'Food' },
    { description: 'Seq B4', amount: '0.75', category: 'Food' },
    { description: 'Seq B5', amount: '41.00', category: 'Food' },
  ]),
];

export interface MonthIsolationCase {
  title: string;
  month: Month;
  date: string;
  description: string;
  amount: string;
  category: Category;
  expectedCount: number;
  expectedTotal: number;
  verified: boolean;
}

/** One distinct posting per month (non-default dates): each month shows only its own line; the others stay at the seed. */
export const MONTH_ISOLATION_CASES: MonthIsolationCase[] = (
  [
    ['Jan', '2026-01-07', 'Isolation Jan', '17.17', 'Food'],
    ['Feb', '2026-02-27', 'Isolation Feb', '27.27', 'Transport'],
    ['Mar', '2026-03-30', 'Isolation Mar', '37.37', 'Health'],
  ] as [Month, string, string, string, Category][]
).map(([month, date, description, amount, category]) => ({
  title: `${month} posting (${date}) is visible only in ${month}`,
  month,
  date,
  description,
  amount,
  category,
  expectedCount: SEED.transactionsPerMonth + 1,
  expectedTotal: round2(SEED.totalPerMonth + Number(amount)),
  verified: false,
}));

export interface PostThenFilterCase {
  title: string;
  description: string;
  amount: string;
  postedCategory: Category;
  /** Category filter + search term applied after posting (March). */
  filterCategory: Category;
  term: string;
  expectedRows: number;
  expectedTotal: number;
  verified: boolean;
}

/** Freshly posted line, then category filter AND search together: only the posting's own category + term combination matches. */
export const POST_THEN_FILTER_CASES: PostThenFilterCase[] = [
  { title: 'matching category and term finds the new line', description: 'Zebra crossing fee', amount: '18.18', postedCategory: 'Transport', filterCategory: 'Transport', term: 'zebra', expectedRows: 1, expectedTotal: 18.18, verified: false },
  { title: 'upper-case term still matches within the matching category', description: 'Zebra crossing fee', amount: '18.18', postedCategory: 'Transport', filterCategory: 'Transport', term: 'ZEBRA CROSSING', expectedRows: 1, expectedTotal: 18.18, verified: false },
  { title: 'same term under a different category yields nothing', description: 'Zebra crossing fee', amount: '18.18', postedCategory: 'Transport', filterCategory: 'Food', term: 'zebra', expectedRows: 0, expectedTotal: 0, verified: false },
  { title: 'category filter alone keeps seed lines plus the new one', description: 'Zebra crossing fee', amount: '18.18', postedCategory: 'Transport', filterCategory: 'Transport', term: '', expectedRows: SEED.byCategory.Transport.count + 1, expectedTotal: round2(SEED.byCategory.Transport.total + 18.18), verified: false },
];

export interface DescriptionBoundaryCase {
  title: string;
  description: string;
  amount: string;
  category: Category;
  /** Text expected in the row; null = not yet observed (e.g. trimming behaviour). */
  expectedRowText: string | null;
  verified: boolean;
}

/** Description boundaries not covered by DESCRIPTION_CASES (single char, 255 chars, padding, escapes, CJK/RTL). */
export const DESCRIPTION_BOUNDARY_CASES: DescriptionBoundaryCase[] = [
  { title: 'single character description', description: 'X', amount: '4.44', category: 'Shopping', expectedRowText: 'X', verified: false },
  { title: 'long text (255 chars)', description: 'M'.repeat(255), amount: '5.05', category: 'Utilities', expectedRowText: 'M'.repeat(255), verified: false },
  { title: 'leading and trailing spaces around text', description: '  Padded entry  ', amount: '6.06', category: 'Subscriptions', expectedRowText: null, verified: false },
  { title: 'backslash and percent characters', description: 'C:\\temp 100% done', amount: '7.07', category: 'Entertainment', expectedRowText: 'C:\\temp 100% done', verified: false },
  { title: 'CJK and right-to-left text', description: '月次家賃 تجربة', amount: '8.08', category: 'Housing', expectedRowText: '月次家賃 تجربة', verified: false },
];

export interface ExtremeAmountCase {
  title: string;
  amount: string;
  category: Category;
  description: string;
  expectedTotalDelta: number;
  verified: boolean;
}

/** Magnitude/precision values not used by earlier datasets (March ledger). */
export const EXTREME_AMOUNT_CASES: ExtremeAmountCase[] = [
  { title: 'near-maximum two-decimal value', amount: '99999999.99', category: 'Housing', description: 'Extreme 99,999,999.99', expectedTotalDelta: 99999999.99, verified: false },
  { title: 'half unit written with one decimal', amount: '0.5', category: 'Food', description: 'Extreme 0.5', expectedTotalDelta: 0.5, verified: false },
  { title: 'thousands with a single decimal', amount: '1234.5', category: 'Shopping', description: 'Extreme 1234.5', expectedTotalDelta: 1234.5, verified: false },
  { title: 'sub-cent amount (3 decimals, below one cent)', amount: '0.001', category: 'Subscriptions', description: 'Extreme 0.001', expectedTotalDelta: 0.001, verified: false },
];
