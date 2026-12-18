import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Extra critical-scenario datasets for Expenses. Data only: no browser logic.
 *
 * Complements tests/data/expenses.scenarios.ts and tests/data/expenses.critical.scenarios.ts.
 * Values below are NOT used by those files (which already use dates 2026-01-01/15/31,
 * 2026-02-01/15/20/28, 2026-03-01/10/15/28/31 and amounts 115, 21, 215, 315, 10.10,
 * 20.20, 30.30, 480, 64.10, 215, 1850.40, 23.75, 61.20, 89.99, 149.00, 112.35,
 * 999.99, 14.99, 0.10, 0.20, 0.30, 75.00, 100.25, 12.50, 250, 1e2, ...).
 *
 * Baseline: openExpensesSeeded (Math.random = 0) -> every month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, all dated the 1st.
 * Form default date is 2026-03-15 (Mar).
 *
 * `verified: true`  = same mechanism as an already-observed passing test, new values.
 * `verified: false` = expectation derived from seed arithmetic only; confirm on first run.
 * Not executed; statically derived.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface MonthEdgePostingCase {
  title: string;
  date: string;
  visibleIn: Month;
  description: string;
  amount: string;
  /** Months that must remain at the seed baseline. */
  untouched: Month[];
  verified: boolean;
}

/** Days adjacent to month boundaries (2nd / penultimate day) plus a mid-March day. */
export const MONTH_EDGE_POSTING_CASES: MonthEdgePostingCase[] = [
  { title: 'second day of January', date: '2026-01-02', visibleIn: 'Jan', description: 'Jan 2 edge booking', amount: '42', untouched: ['Feb', 'Mar'], verified: true },
  { title: 'penultimate day of January', date: '2026-01-30', visibleIn: 'Jan', description: 'Jan 30 edge booking', amount: '43', untouched: ['Feb', 'Mar'], verified: true },
  { title: 'second day of February', date: '2026-02-02', visibleIn: 'Feb', description: 'Feb 2 edge booking', amount: '44', untouched: ['Jan', 'Mar'], verified: true },
  { title: 'penultimate day of February', date: '2026-02-27', visibleIn: 'Feb', description: 'Feb 27 edge booking', amount: '45', untouched: ['Jan', 'Mar'], verified: true },
  { title: 'second day of March', date: '2026-03-02', visibleIn: 'Mar', description: 'Mar 2 edge booking', amount: '46', untouched: ['Jan', 'Feb'], verified: true },
  { title: 'penultimate day of March', date: '2026-03-30', visibleIn: 'Mar', description: 'Mar 30 edge booking', amount: '47', untouched: ['Jan', 'Feb'], verified: true },
];

export interface SameMonthBatch {
  title: string;
  month: Month;
  postings: { description: string; amount: string; date: string }[];
  expectedCount: number;
  expectedTotal: number;
  verified: boolean;
}

/** Several postings into one month: count and total are exact arithmetic over the seed. */
export const SAME_MONTH_BATCHES: SameMonthBatch[] = [
  {
    title: 'three thirds sum to a round hundred in February',
    month: 'Feb',
    postings: [
      { description: 'Split A', amount: '33.33', date: '2026-02-05' },
      { description: 'Split B', amount: '33.33', date: '2026-02-06' },
      { description: 'Split C', amount: '33.34', date: '2026-02-07' },
    ],
    expectedCount: SEED.transactionsPerMonth + 3,
    expectedTotal: round2(SEED.totalPerMonth + 100),
    verified: false,
  },
  {
    title: 'large and tiny postings in January keep cents exact',
    month: 'Jan',
    postings: [
      { description: 'Big ticket', amount: '9999.99', date: '2026-01-12' },
      { description: 'Tiny ticket', amount: '0.05', date: '2026-01-13' },
    ],
    expectedCount: SEED.transactionsPerMonth + 2,
    expectedTotal: round2(SEED.totalPerMonth + 10000.04),
    verified: false,
  },
  {
    title: 'same description posted in two different months stays separate',
    month: 'Mar',
    postings: [{ description: 'Recurring licence', amount: '59.90', date: '2026-03-12' }],
    expectedCount: SEED.transactionsPerMonth + 1,
    expectedTotal: round2(SEED.totalPerMonth + 59.9),
    verified: true,
  },
];

export interface CategoryFilterAfterPostingCase {
  title: string;
  category: Category;
  description: string;
  amount: string;
  date: string;
  month: Month;
  /** Rows under the category filter in that month once posted. */
  expectedCategoryCount: number;
  expectedCategoryTotal: number;
  verified: boolean;
}

/** Category filter combined with a non-default month (existing data only covers March). */
export const CATEGORY_FILTER_OTHER_MONTH_CASES: CategoryFilterAfterPostingCase[] = (
  [
    { category: 'Housing', amount: '1325.50', month: 'Jan', date: '2026-01-20' },
    { category: 'Food', amount: '47.30', month: 'Feb', date: '2026-02-18' },
    { category: 'Health', amount: '210.00', month: 'Feb', date: '2026-02-22' },
    { category: 'Subscriptions', amount: '29.99', month: 'Jan', date: '2026-01-25' },
  ] as { category: Category; amount: string; month: Month; date: string }[]
).map((c) => ({
  title: `${c.category} posting in ${c.month} updates that month's category subtotal`,
  category: c.category,
  description: `Other-month ${c.category} posting`,
  amount: c.amount,
  date: c.date,
  month: c.month,
  expectedCategoryCount: SEED.byCategory[c.category].count + 1,
  expectedCategoryTotal: round2(SEED.byCategory[c.category].total + Number(c.amount)),
  verified: false,
}));

export interface FreshSearchCase {
  title: string;
  /** Posted first, then searched. */
  description: string;
  amount: string;
  term: string;
  expectedRows: number;
  verified: boolean;
}

/** Search over freshly posted lines: each posts one line, so expected rows are exact. */
export const FRESH_SEARCH_CASES: FreshSearchCase[] = [
  { title: 'leading fragment of the description', description: 'Quarterly accounting fee', amount: '320', term: 'Quarterly', expectedRows: 1, verified: true },
  { title: 'trailing fragment of the description', description: 'Warehouse insurance premium', amount: '188.20', term: 'premium', expectedRows: 1, verified: true },
  { title: 'lower-case term vs. capitalised description', description: 'Legal Counsel Retainer', amount: '700', term: 'counsel', expectedRows: 1, verified: true },
  { title: 'digits inside the description', description: 'Invoice 20260318', amount: '52', term: '20260318', expectedRows: 1, verified: false },
  { title: 'hyphenated description', description: 'Pre-paid courier', amount: '36.40', term: 'pre-paid', expectedRows: 1, verified: false },
];

export interface SeedTotalsAfterSearchCase {
  title: string;
  term: string;
  month: Month;
  expectedRows: number;
  expectedTotal: number;
  verified: boolean;
}

/** Searches over the untouched seed in other months (seed lines are dated the 1st of each month). */
export const SEED_SEARCH_OTHER_MONTH_CASES: SeedTotalsAfterSearchCase[] = [
  { title: 'January date fragment matches every seeded January line', term: '2026-01-01', month: 'Jan', expectedRows: SEED.transactionsPerMonth, expectedTotal: SEED.totalPerMonth, verified: false },
  { title: 'March date fragment finds nothing in February', term: '2026-03', month: 'Feb', expectedRows: 0, expectedTotal: 0, verified: false },
  { title: 'Housing category name in February', term: 'housing', month: 'Feb', expectedRows: SEED.byCategory.Housing.count, expectedTotal: SEED.byCategory.Housing.total, verified: false },
];
