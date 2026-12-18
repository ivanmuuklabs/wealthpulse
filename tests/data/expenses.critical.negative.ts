import type { Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Datasets for critical Expenses scenarios, generated after PR #118. Data only:
 * no browser logic, no spec consumes this file yet.
 *
 * Complements tests/data/expenses.scenarios.ts and tests/data/expenses.critical.scenarios.ts.
 * Inputs here are not used by those datasets or by the existing expenses specs
 * (descriptions/terms below are new strings).
 *
 * Baseline: openExpensesSeeded (Math.random = 0) -> every month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth.
 * Form default date is 2026-03-15 (Mar).
 *
 * `verified: false` = expectation derived from seed arithmetic and the behaviour
 * described in PR #118 (search scoped to the selected month, substring-based);
 * not observed in a run. Confirm on first execution before asserting.
 */

export interface RejectedSubmissionCase {
  title: string;
  /** Empty string = field left empty. */
  description: string;
  amount: string;
  date: string;
  /** Months that must remain at the seed baseline after the rejected attempt. */
  untouched: Month[];
  verified: boolean;
}

/** Missing-field submissions (handleAdd guard: `!fDesc || !fAmt`) in every selectable period. */
export const REJECTED_SUBMISSION_CASES: RejectedSubmissionCase[] = [
  { title: 'empty amount, February date', description: 'No amount, February', amount: '', date: '2026-02-10', untouched: ['Jan', 'Feb', 'Mar'], verified: false },
  { title: 'empty description, March date', description: '', amount: '63.40', date: '2026-03-20', untouched: ['Jan', 'Feb', 'Mar'], verified: false },
  { title: 'both description and amount empty', description: '', amount: '', date: '2026-01-20', untouched: ['Jan', 'Feb', 'Mar'], verified: false },
];

export interface CrossPeriodSearchCase {
  title: string;
  description: string;
  amount: string;
  postedDate: string;
  postedIn: Month;
  /** Month selected when searching. */
  searchIn: Month;
  term: string;
  /** Rows expected in `searchIn` for this term. */
  expectedRows: number;
  /** Total expected in `searchIn` for this term. */
  expectedTotal: number;
  verified: boolean;
}

/** A line posted in one month must not surface when searching another month, but must in its own. */
export const CROSS_PERIOD_SEARCH_CASES: CrossPeriodSearchCase[] = [
  { title: 'January line searched from February', description: 'Jan audit fee', amount: '305', postedDate: '2026-01-12', postedIn: 'Jan', searchIn: 'Feb', term: 'Jan audit fee', expectedRows: 0, expectedTotal: 0, verified: false },
  { title: 'February line searched from January', description: 'Feb insurance premium', amount: '188.50', postedDate: '2026-02-18', postedIn: 'Feb', searchIn: 'Jan', term: 'insurance premium', expectedRows: 0, expectedTotal: 0, verified: false },
  { title: 'March line searched from its own month', description: 'Mar legal retainer', amount: '720', postedDate: '2026-03-05', postedIn: 'Mar', searchIn: 'Mar', term: 'legal retainer', expectedRows: 1, expectedTotal: 720, verified: false },
];

export interface NonMatchingSearchCase {
  title: string;
  description: string;
  amount: string;
  term: string;
  verified: boolean;
}

/** Terms that must NOT match a freshly posted line (search is substring-based). Each expects 0 rows and Total: $0.00. */
export const NON_MATCHING_SEARCH_CASES: NonMatchingSearchCase[] = [
  { title: 'extra trailing word', description: 'Equipment lease Q1', amount: '260', term: 'lease Q1 extra', verified: false },
  { title: 'extra leading characters', description: 'Equipment lease Q1', amount: '260', term: 'xEquipment', verified: false },
  { title: 'words in reversed order', description: 'Warehouse rent January', amount: '890', term: 'January rent', verified: false },
  { title: 'near-miss typo', description: 'Warehouse rent January', amount: '890', term: 'Warehosue', verified: false },
];

export interface CumulativePostingCase {
  title: string;
  postings: { description: string; amount: string; date: string; month: Month }[];
  /** Expected month totals after all postings (seed + sum for that month). */
  expectedTotals: Record<Month, number>;
  expectedCounts: Record<Month, number>;
  verified: boolean;
}

/** Several postings in the same month plus one elsewhere: totals are exact cents arithmetic over the seed. */
export const CUMULATIVE_POSTING_CASES: CumulativePostingCase[] = [
  {
    title: 'two January lines and one March line',
    postings: [
      { description: 'Cumulative Jan A', amount: '100.10', date: '2026-01-08', month: 'Jan' },
      { description: 'Cumulative Jan B', amount: '200.20', date: '2026-01-22', month: 'Jan' },
      { description: 'Cumulative Mar A', amount: '300.30', date: '2026-03-08', month: 'Mar' },
    ],
    expectedTotals: {
      Jan: Math.round((SEED.totalPerMonth + 100.1 + 200.2) * 100) / 100,
      Feb: SEED.totalPerMonth,
      Mar: Math.round((SEED.totalPerMonth + 300.3) * 100) / 100,
    },
    expectedCounts: {
      Jan: SEED.transactionsPerMonth + 2,
      Feb: SEED.transactionsPerMonth,
      Mar: SEED.transactionsPerMonth + 1,
    },
    verified: false,
  },
];
