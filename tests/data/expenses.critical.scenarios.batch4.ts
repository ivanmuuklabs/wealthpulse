import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Fourth batch of critical-scenario datasets for Expenses. Data only: no browser logic.
 *
 * Complements expenses.scenarios.ts, expenses.critical.scenarios.ts,
 * expenses.critical.scenarios.extra.ts and expenses.critical.scenarios.more.ts.
 * Values here are not used by those files
 * (new dates: 2026-01-08/27, 2026-02-12/19, 2026-03-06/17/26;
 *  new amounts: 3.33, 6.66, 13.13, 27.27, 54.54, 88.08, 171.71, 2468.13, 9.09, 4.40).
 *
 * Baseline: openExpensesSeeded (Math.random = 0) -> every month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, all dated the 1st.
 * Form default date is 2026-03-15 (Mar).
 *
 * All entries are `verified: false`: expectations derived from seed arithmetic /
 * unobserved app behaviour; confirm on first run. Not executed, statically derived;
 * imports mirror the existing data files but were not compiled.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface RemainingCategoryOtherMonthCase {
  title: string;
  category: Category;
  description: string;
  amount: string;
  date: string;
  month: Month;
  expectedCategoryCount: number;
  expectedCategoryTotal: number;
  expectedMonthTotal: number;
  verified: boolean;
}

/** Category subtotal and month total in Jan/Feb for categories not yet exercised outside March. */
export const CATEGORY_OTHER_MONTH_TOTAL_CASES: RemainingCategoryOtherMonthCase[] = (
  [
    { category: 'Transport', amount: '54.54', month: 'Jan', date: '2026-01-08' },
    { category: 'Utilities', amount: '88.08', month: 'Feb', date: '2026-02-12' },
    { category: 'Entertainment', amount: '13.13', month: 'Jan', date: '2026-01-27' },
    { category: 'Shopping', amount: '171.71', month: 'Feb', date: '2026-02-19' },
  ] as { category: Category; amount: string; month: Month; date: string }[]
).map((c) => ({
  title: `${c.category} posting in ${c.month} updates the category subtotal and the month total`,
  category: c.category,
  description: `Batch4 ${c.category} posting`,
  amount: c.amount,
  date: c.date,
  month: c.month,
  expectedCategoryCount: SEED.byCategory[c.category].count + 1,
  expectedCategoryTotal: round2(SEED.byCategory[c.category].total + Number(c.amount)),
  expectedMonthTotal: round2(SEED.totalPerMonth + Number(c.amount)),
  verified: false,
}));

export interface AmountFormatCase {
  title: string;
  description: string;
  amount: string;
  category: Category;
  date: string;
  month: Month;
  expectedTotalDelta: number;
  verified: boolean;
}

/** Equivalent numeric spellings in March: ledger must move by the numeric value only. */
export const AMOUNT_FORMAT_CASES: AmountFormatCase[] = [
  { title: 'trailing zero kept in input', description: 'Format trailing zero', amount: '4.40', category: 'Food', date: '2026-03-06', month: 'Mar', expectedTotalDelta: 4.4, verified: false },
  { title: 'leading zeros before the integer part', description: 'Format leading zeros', amount: '0009.09', category: 'Transport', date: '2026-03-17', month: 'Mar', expectedTotalDelta: 9.09, verified: false },
  { title: 'single decimal digit', description: 'Format one decimal', amount: '6.6', category: 'Health', date: '2026-03-26', month: 'Mar', expectedTotalDelta: 6.6, verified: false },
  { title: 'thousands value with cents', description: 'Format 2468.13', amount: '2468.13', category: 'Housing', date: '2026-03-17', month: 'Mar', expectedTotalDelta: 2468.13, verified: false },
];

export interface AllCategoriesBatch {
  title: string;
  month: Month;
  postings: { description: string; amount: string; category: Category; date: string }[];
  expectedCount: number;
  expectedTotal: number;
  verified: boolean;
}

/** One posting in every category in one month: count and total are exact arithmetic over the seed. */
export const ALL_CATEGORIES_BATCHES: AllCategoriesBatch[] = [
  {
    title: 'one posting in each of eight categories in January',
    month: 'Jan',
    postings: [
      { description: 'All cat Housing', amount: '3.33', category: 'Housing', date: '2026-01-08' },
      { description: 'All cat Food', amount: '6.66', category: 'Food', date: '2026-01-08' },
      { description: 'All cat Transport', amount: '13.13', category: 'Transport', date: '2026-01-27' },
      { description: 'All cat Entertainment', amount: '27.27', category: 'Entertainment', date: '2026-01-27' },
      { description: 'All cat Health', amount: '54.54', category: 'Health', date: '2026-01-08' },
      { description: 'All cat Utilities', amount: '88.08', category: 'Utilities', date: '2026-01-27' },
      { description: 'All cat Shopping', amount: '171.71', category: 'Shopping', date: '2026-01-08' },
      { description: 'All cat Subscriptions', amount: '9.09', category: 'Subscriptions', date: '2026-01-27' },
    ],
    expectedCount: SEED.transactionsPerMonth + 8,
    expectedTotal: round2(SEED.totalPerMonth + 3.33 + 6.66 + 13.13 + 27.27 + 54.54 + 88.08 + 171.71 + 9.09),
    verified: false,
  },
];

export interface IdenticalAcrossMonthsBatch {
  title: string;
  description: string;
  amount: string;
  category: Category;
  postings: { date: string; month: Month }[];
}

/** Same description/amount/category posted in each month: each month gains exactly one row. */
export const IDENTICAL_ACROSS_MONTHS_BATCHES: IdenticalAcrossMonthsBatch[] = [
  {
    title: 'identical posting in Jan, Feb and Mar is counted once per month',
    description: 'Batch4 shared subscription',
    amount: '27.27',
    category: 'Subscriptions',
    postings: [
      { date: '2026-01-08', month: 'Jan' },
      { date: '2026-02-12', month: 'Feb' },
      { date: '2026-03-06', month: 'Mar' },
    ],
  },
];

export interface DescriptionBoundaryCase {
  title: string;
  description: string;
  verified: boolean;
}

/** Description length/whitespace boundaries; must be stored and displayed as entered (trimming unobserved). */
export const DESCRIPTION_BOUNDARY_CASES: DescriptionBoundaryCase[] = [
  { title: 'single character', description: 'Z', verified: false },
  { title: 'long text (255 chars)', description: 'M'.repeat(255), verified: false },
  { title: 'internal double space', description: 'Two  spaces inside', verified: false },
  { title: 'digits only', description: '20260326', verified: false },
];

export interface PaddedSearchCase {
  title: string;
  /** Posted first, then searched. */
  description: string;
  amount: string;
  term: string;
  expectedRows: number;
  verified: boolean;
}

/** Search over freshly posted lines with padding / mixed-case variants; each posts one line. */
export const PADDED_SEARCH_CASES: PaddedSearchCase[] = [
  { title: 'term with surrounding spaces', description: 'Batch4 padded lookup', amount: '3.33', term: ' padded ', expectedRows: 1, verified: false },
  { title: 'mixed-case term', description: 'Batch4 Mixed Case Lookup', amount: '6.66', term: 'mIxEd cAsE', expectedRows: 1, verified: false },
  { title: 'term longer than the description', description: 'Short', amount: '4.40', term: 'Short and then some extra words', expectedRows: 0, verified: false },
];
