import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Expenses datasets generated after PR #176. Data only: no browser logic, not consumed by any spec yet.
 *
 * Complements tests/data/expenses.scenarios.ts, expenses.critical.scenarios.ts and
 * expenses.critical.scenarios.extra.ts. Descriptions, amounts and dates here are new
 * (none reuse values from those files).
 *
 * Baseline: openExpensesSeeded (Math.random = 0) -> every month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, all dated the 1st.
 * Form default date is 2026-03-15 (Mar).
 *
 * `verified: false` = expectation derived from seed arithmetic or unconfirmed app behaviour
 * (e.g. validation rules); confirm on first run. Not executed; statically derived.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface InvalidSubmissionCase {
  title: string;
  description: string;
  amount: string;
  /** Intended outcome: nothing is added; count and total stay at the seed baseline (Mar). */
  expectedCount: number;
  expectedTotal: number;
  verified: boolean;
}

/** Inputs a user could plausibly type that should not create a ledger line. App validation is unconfirmed. */
export const INVALID_SUBMISSION_CASES: InvalidSubmissionCase[] = [
  { title: 'empty description with a valid amount', description: '', amount: '17.40', expectedCount: SEED.transactionsPerMonth, expectedTotal: SEED.totalPerMonth, verified: false },
  { title: 'valid description with an empty amount', description: 'Missing amount line', amount: '', expectedCount: SEED.transactionsPerMonth, expectedTotal: SEED.totalPerMonth, verified: false },
  { title: 'zero amount', description: 'Zero amount line', amount: '0', expectedCount: SEED.transactionsPerMonth, expectedTotal: SEED.totalPerMonth, verified: false },
  { title: 'negative amount', description: 'Negative amount line', amount: '-35.55', expectedCount: SEED.transactionsPerMonth, expectedTotal: SEED.totalPerMonth, verified: false },
  { title: 'whitespace-only description', description: '   ', amount: '18.80', expectedCount: SEED.transactionsPerMonth, expectedTotal: SEED.totalPerMonth, verified: false },
];

export interface SpecialTextCase {
  title: string;
  description: string;
  amount: string;
  /** Search term expected to find exactly this line. */
  term: string;
  expectedRows: number;
  verified: boolean;
}

/** Descriptions with markup, symbols, accents and length: must render as plain text and stay searchable. */
export const SPECIAL_TEXT_CASES: SpecialTextCase[] = [
  { title: 'markup-like description renders as text', description: '<b>Bold vendor</b> & Co', amount: '27.45', term: 'Bold vendor', expectedRows: 1, verified: false },
  { title: 'accented characters', description: 'Café Münster Frühstück', amount: '16.85', term: 'münster', expectedRows: 1, verified: false },
  { title: 'regex metacharacters are literal in search', description: 'Fee (A+B)* [promo]', amount: '9.35', term: '(A+B)*', expectedRows: 1, verified: false },
  { title: 'very long description', description: 'Annual regional logistics and warehousing service agreement renewal 2026', amount: '58.65', term: 'warehousing service', expectedRows: 1, verified: false },
];

export interface AmountPrecisionCase {
  title: string;
  amount: string;
  /** Expected ledger total in March after posting. */
  expectedTotal: number;
  verified: boolean;
}

/** Boundary amounts (rounding, large and tiny values) not used by earlier datasets. */
export const AMOUNT_PRECISION_CASES: AmountPrecisionCase[] = [
  { title: 'sub-cent amount rounding up (0.005)', amount: '0.005', expectedTotal: round2(SEED.totalPerMonth + 0.01), verified: false },
  { title: 'smallest valid cent amount (0.02)', amount: '0.02', expectedTotal: round2(SEED.totalPerMonth + 0.02), verified: false },
  { title: 'large amount with thousands separator on display', amount: '123456.78', expectedTotal: round2(SEED.totalPerMonth + 123456.78), verified: false },
  { title: 'amount with leading zeros', amount: '007.50', expectedTotal: round2(SEED.totalPerMonth + 7.5), verified: false },
];

export interface CombinedFilterCase {
  title: string;
  month: Month;
  date: string;
  category: Category;
  description: string;
  amount: string;
  /** Search term typed together with the category filter. */
  term: string;
  filterCategory: Category;
  expectedRows: number;
  expectedTotal: number;
  verified: boolean;
}

/** Month + category filter + search combined; expected values are seed arithmetic. */
export const COMBINED_FILTER_CASES: CombinedFilterCase[] = [
  {
    title: 'Feb Utilities posting found by search under the Utilities filter',
    month: 'Feb', date: '2026-02-09', category: 'Utilities', description: 'Water network surcharge', amount: '44.65',
    term: 'surcharge', filterCategory: 'Utilities', expectedRows: 1, expectedTotal: 44.65, verified: false,
  },
  {
    title: 'Jan Health posting hidden by the Transport filter',
    month: 'Jan', date: '2026-01-08', category: 'Health', description: 'Dental checkup copay', amount: '73.10',
    term: 'copay', filterCategory: 'Transport', expectedRows: 0, expectedTotal: 0, verified: false,
  },
  {
    title: 'Mar Subscriptions posting found by lower-case category-name search',
    month: 'Mar', date: '2026-03-06', category: 'Subscriptions', description: 'Streaming bundle annual', amount: '119.90',
    term: 'bundle', filterCategory: 'Subscriptions', expectedRows: 1, expectedTotal: 119.9, verified: false,
  },
];

export interface MonthIsolationCase {
  title: string;
  date: string;
  postedFrom: Month;
  visibleIn: Month;
  description: string;
  amount: string;
  untouched: Month[];
  verified: boolean;
}

/** Posting with a date in a different month than the one being viewed: it must land in the date's month. */
export const CROSS_VIEW_POSTING_CASES: MonthIsolationCase[] = [
  { title: 'viewing Jan, posting a Feb 11 date', date: '2026-02-11', postedFrom: 'Jan', visibleIn: 'Feb', description: 'Cross view Feb 11', amount: '31.15', untouched: ['Jan', 'Mar'], verified: false },
  { title: 'viewing Feb, posting a Mar 21 date', date: '2026-03-21', postedFrom: 'Feb', visibleIn: 'Mar', description: 'Cross view Mar 21', amount: '32.25', untouched: ['Jan', 'Feb'], verified: false },
  { title: 'viewing Mar, posting a Jan 23 date', date: '2026-01-23', postedFrom: 'Mar', visibleIn: 'Jan', description: 'Cross view Jan 23', amount: '33.35', untouched: ['Feb', 'Mar'], verified: false },
];
