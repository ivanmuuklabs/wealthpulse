import type { Category } from '../pages/ExpensesPage';
import type {
  AmountCase,
  PeriodCase,
  DescriptionCase,
  SearchCase,
  PostingBatch,
} from './expenses.scenarios';
import { SEED } from '../helpers/expensesSetup';

/**
 * Edge-case critical datasets for Expenses. Data only: no browser logic.
 *
 * Complements expenses.scenarios.ts, expenses.critical.scenarios.ts,
 * expenses.critical.scenarios.extra.ts and expenses.critical.scenarios.more.ts,
 * reusing the shapes of expenses.scenarios.ts. Values avoid those already present
 * there (e.g. 1000000.00, 19.999, 0.10/0.20/0.30, 250, 1e2, 75.00, the month-boundary
 * dates, Jan 5/8/10/12/14/15/18/20/25, Feb 25, Mar 22 ...).
 *
 * Baseline: openExpensesSeeded -> every month holds SEED.transactionsPerMonth
 * transactions totalling SEED.totalPerMonth, all dated the 1st. Form default
 * date is 2026-03-15 (Mar). Only Jan-Mar 2026 are selectable.
 *
 * `verified: false` = derived from arithmetic/assumption only; confirm on first run.
 * No entry here has been observed in a passing run, so none is marked verified: true.
 * Not executed; no spec consumes this data yet.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Amount boundaries not covered yet (default month, Mar). */
export const EDGE_AMOUNT_CASES: AmountCase[] = [
  { title: 'largest realistic value with cents', description: 'Edge max amount', amount: '9999999.99', category: 'Housing', expectedTotalDelta: 9999999.99, verified: false },
  { title: 'single decimal place is shown with two decimals', description: 'Edge one decimal', amount: '1234.5', category: 'Shopping', expectedTotalDelta: 1234.5, verified: false },
  { title: 'leading-zero decimal below one', description: 'Edge half unit', amount: '0.50', category: 'Food', expectedTotalDelta: 0.5, verified: false },
  { title: 'repeating decimal input (3 decimals)', description: 'Edge repeating', amount: '33.333', category: 'Utilities', expectedTotalDelta: 33.333, verified: false },
  { title: 'single-digit whole number', description: 'Edge single digit', amount: '7', category: 'Subscriptions', expectedTotalDelta: 7, verified: false },
];

/** Dates adjacent to the month boundaries and just outside the selectable window. */
export const EDGE_PERIOD_CASES: PeriodCase[] = [
  { title: 'second day of January', date: '2026-01-02', visibleIn: 'Jan', description: 'Jan 2 booking', amount: '52', verified: false },
  { title: 'penultimate day of January', date: '2026-01-30', visibleIn: 'Jan', description: 'Jan 30 booking', amount: '53', verified: false },
  { title: 'second day of February', date: '2026-02-02', visibleIn: 'Feb', description: 'Feb 2 booking', amount: '54', verified: false },
  { title: 'penultimate day of February (non-leap year)', date: '2026-02-27', visibleIn: 'Feb', description: 'Feb 27 booking', amount: '55', verified: false },
  { title: 'second day of March', date: '2026-03-02', visibleIn: 'Mar', description: 'Mar 2 booking', amount: '56', verified: false },
  { title: 'penultimate day of March', date: '2026-03-30', visibleIn: 'Mar', description: 'Mar 30 booking', amount: '57', verified: false },
  // Outside the selectable window: assumed visible in no period (same assumption as PERIOD_CASES).
  { title: 'leap-day style date that does not exist in 2026 is not a Feb booking', date: '2026-02-29', visibleIn: null, description: 'Feb 29 booking', amount: '58', verified: false },
  { title: 'far-future date', date: '2027-01-01', visibleIn: null, description: 'Future booking', amount: '59', verified: false },
];

/** Description content stored and displayed verbatim: new character classes. */
export const EDGE_DESCRIPTION_CASES: DescriptionCase[] = [
  { title: 'percent sign and hash', description: 'Receipt #4521 (50% off)', verified: false },
  { title: 'backslashes and colon', description: 'C:\\temp\\file.csv', verified: false },
  { title: 'CJK characters', description: '日本語 経費 報告', verified: false },
  { title: 'HTML entity text is not decoded', description: '&lt;b&gt;bold&lt;/b&gt; &amp; more', verified: false },
  { title: 'leading and trailing punctuation', description: '...pending approval!!!', verified: false },
  { title: 'long text without spaces (80 chars)', description: 'W'.repeat(80), verified: false },
];

/** Search terms with regex/wildcard-like characters; none should throw or match unexpectedly. */
export const EDGE_SEARCH_CASES: SearchCase[] = [
  { title: 'percent wildcard-like character', term: '%', expectedRows: 0, verified: false },
  { title: 'asterisk wildcard-like character', term: '*', expectedRows: 0, verified: false },
  { title: 'single backslash', term: '\\', expectedRows: 0, verified: false },
  { title: 'regex alternation', term: 'a|b', expectedRows: 0, verified: false },
  { title: 'very long term matching nothing', term: 'x'.repeat(200), expectedRows: 0, verified: false },
  { title: 'single dot (matches only if descriptions contain a dot)', term: '.', expectedRows: null, verified: false },
];

const CATEGORIES_ALL = Object.keys(SEED.byCategory) as Category[];

/** Batches with exact arithmetic over the seed, stressing floating-point accumulation. */
export const EDGE_POSTING_BATCHES: PostingBatch[] = [
  {
    title: 'ten postings of 0.10 in Food add exactly 1.00',
    postings: Array.from({ length: 10 }, (_, i) => ({
      description: `Tenth ${i + 1}`,
      amount: '0.10',
      category: 'Food' as Category,
    })),
    expectedCount: SEED.transactionsPerMonth + 10,
    expectedTotal: round2(SEED.totalPerMonth + 1),
  },
  {
    title: 'float-sensitive trio 0.70 + 0.10 + 0.05 across categories',
    postings: [
      { description: 'Trio A', amount: '0.70', category: 'Transport' },
      { description: 'Trio B', amount: '0.10', category: 'Entertainment' },
      { description: 'Trio C', amount: '0.05', category: 'Shopping' },
    ],
    expectedCount: SEED.transactionsPerMonth + 3,
    expectedTotal: round2(SEED.totalPerMonth + 0.85),
  },
  {
    title: 'one posting in every category adds their exact sum',
    postings: CATEGORIES_ALL.map((category, i) => ({
      description: `Sweep ${category}`,
      amount: String(i + 1),
      category,
    })),
    expectedCount: SEED.transactionsPerMonth + CATEGORIES_ALL.length,
    // 1 + 2 + ... + n
    expectedTotal: SEED.totalPerMonth + (CATEGORIES_ALL.length * (CATEGORIES_ALL.length + 1)) / 2,
  },
];
