import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Further critical-scenario datasets for Expenses. Data only: no browser logic.
 *
 * Complements expenses.scenarios.ts, expenses.critical.scenarios.ts and
 * expenses.critical.scenarios.extra.ts. Values here are not used by those files
 * (new dates: 2026-01-05/22, 2026-02-09/25, 2026-03-03/20/24; new amounts:
 * 0.07, 0.99, 1234.56, 99999.99, 7.77, 18.18, 26.40, 505.05, 8.88, 360.60).
 *
 * Baseline: openExpensesSeeded (Math.random = 0) -> every month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, all dated the 1st.
 * Form default date is 2026-03-15 (Mar).
 *
 * `verified: false` = expectation derived from seed arithmetic / unobserved app
 * behaviour only; confirm on first run. Not executed; statically derived.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface PrecisionAmountCase {
  title: string;
  description: string;
  amount: string;
  category: Category;
  date: string;
  month: Month;
  expectedTotalDelta: number;
  verified: boolean;
}

/** Cent-level and large-magnitude amounts in the default month; ledger moves by exactly the amount. */
export const PRECISION_AMOUNT_CASES: PrecisionAmountCase[] = [
  { title: 'seven cents', description: 'Precision seven cents', amount: '0.07', category: 'Food', date: '2026-03-03', month: 'Mar', expectedTotalDelta: 0.07, verified: false },
  { title: 'ninety-nine cents', description: 'Precision ninety-nine cents', amount: '0.99', category: 'Subscriptions', date: '2026-03-03', month: 'Mar', expectedTotalDelta: 0.99, verified: false },
  { title: 'thousands with cents', description: 'Precision 1234.56', amount: '1234.56', category: 'Housing', date: '2026-03-20', month: 'Mar', expectedTotalDelta: 1234.56, verified: false },
  { title: 'just below one hundred thousand', description: 'Precision 99999.99', amount: '99999.99', category: 'Shopping', date: '2026-03-24', month: 'Mar', expectedTotalDelta: 99999.99, verified: false },
];

export interface MultiCategoryBatch {
  title: string;
  month: Month;
  postings: { description: string; amount: string; category: Category; date: string }[];
  expectedCount: number;
  expectedTotal: number;
  verified: boolean;
}

/** Mixed-category batches in a non-default month: month count/total are exact arithmetic over the seed. */
export const MULTI_CATEGORY_BATCHES: MultiCategoryBatch[] = [
  {
    title: 'three categories posted in February',
    month: 'Feb',
    postings: [
      { description: 'Feb mix Transport', amount: '26.40', category: 'Transport', date: '2026-02-09' },
      { description: 'Feb mix Utilities', amount: '505.05', category: 'Utilities', date: '2026-02-09' },
      { description: 'Feb mix Entertainment', amount: '8.88', category: 'Entertainment', date: '2026-02-25' },
    ],
    expectedCount: SEED.transactionsPerMonth + 3,
    expectedTotal: round2(SEED.totalPerMonth + 26.4 + 505.05 + 8.88),
    verified: false,
  },
  {
    title: 'two postings in January on different days',
    month: 'Jan',
    postings: [
      { description: 'Jan mix Health', amount: '360.60', category: 'Health', date: '2026-01-05' },
      { description: 'Jan mix Food', amount: '18.18', category: 'Food', date: '2026-01-22' },
    ],
    expectedCount: SEED.transactionsPerMonth + 2,
    expectedTotal: round2(SEED.totalPerMonth + 360.6 + 18.18),
    verified: false,
  },
];

export interface CrossPeriodIsolationBatch {
  title: string;
  postings: { description: string; amount: string; date: string; month: Month }[];
}

/** One posting per month on non-boundary days: each month moves only by its own amount. */
export const CROSS_PERIOD_ISOLATION_BATCHES: CrossPeriodIsolationBatch[] = [
  {
    title: 'distinct amounts in Jan, Feb and Mar stay isolated',
    postings: [
      { description: 'Isolation Jan', amount: '7.77', date: '2026-01-22', month: 'Jan' },
      { description: 'Isolation Feb', amount: '18.18', date: '2026-02-25', month: 'Feb' },
      { description: 'Isolation Mar', amount: '26.40', date: '2026-03-20', month: 'Mar' },
    ],
  },
];

export interface SpecialCharDescriptionCase {
  title: string;
  description: string;
  verified: boolean;
}

/** Descriptions that must be stored and displayed verbatim. */
export const SPECIAL_CHAR_DESCRIPTION_CASES: SpecialCharDescriptionCase[] = [
  { title: 'percent sign', description: '100% prepaid', verified: false },
  { title: 'backslash', description: 'Path C:\\temp\\invoice', verified: false },
  { title: 'HTML entity text', description: '&lt;b&gt;bold&lt;/b&gt;', verified: false },
  { title: 'non-Latin script', description: '経費 精算', verified: false },
];

export interface SearchSymbolCase {
  title: string;
  term: string;
  expectedRows: number;
  expectedTotal: number;
  verified: boolean;
}

/** Search terms with regex/wildcard symbols against the untouched March seed: treated literally, so nothing matches. */
export const SEARCH_SYMBOL_CASES: SearchSymbolCase[] = [
  { title: 'dot is literal, not a wildcard', term: '.', expectedRows: 0, expectedTotal: 0, verified: false },
  { title: 'asterisk is literal', term: '*', expectedRows: 0, expectedTotal: 0, verified: false },
  { title: 'percent is literal', term: '%', expectedRows: 0, expectedTotal: 0, verified: false },
  { title: 'underscore is literal', term: '_', expectedRows: 0, expectedTotal: 0, verified: false },
];
