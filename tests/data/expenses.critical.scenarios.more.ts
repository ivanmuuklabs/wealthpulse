import type { Category } from '../pages/ExpensesPage';
import type { MidMonthPeriodCase, DescriptionSearchCase } from './expenses.critical.scenarios';
import { SEED } from '../helpers/expensesSetup';

/**
 * More critical-scenario datasets for Expenses. Data only: no browser logic.
 *
 * Complements expenses.scenarios.ts, expenses.critical.scenarios.ts and
 * expenses.critical.scenarios.extra.ts, reusing their shapes. Values avoid those
 * already present in those files (dates 01/05/10/12/14/15/18/20/25 of Jan-Mar,
 * and the amounts/terms listed there).
 *
 * Baseline: openExpensesSeeded -> every month holds SEED.transactionsPerMonth
 * transactions totalling SEED.totalPerMonth, all dated the 1st. Form default
 * date is 2026-03-15 (Mar).
 *
 * `verified: true` = same mechanism as an existing verified entry with a new value.
 * `verified: false` = derived from arithmetic/assumption only; confirm on first run.
 * Not executed; no spec consumes this data yet.
 */

/** Further mid-month dates (days not yet used) with isolation of the other months. */
export const MORE_MID_MONTH_PERIOD_CASES: MidMonthPeriodCase[] = [
  { title: 'January 8th', date: '2026-01-08', visibleIn: 'Jan', description: 'Jan 8 booking', amount: '180', untouched: ['Feb', 'Mar'], verified: true },
  { title: 'February 25th', date: '2026-02-25', visibleIn: 'Feb', description: 'Feb 25 booking', amount: '225', untouched: ['Jan', 'Mar'], verified: true },
  { title: 'March 22nd', date: '2026-03-22', visibleIn: 'Mar', description: 'Mar 22 booking', amount: '322', untouched: ['Jan', 'Feb'], verified: true },
];

/** Search over freshly posted lines: embedded word, upper-case, hyphen and mid-word fragments. */
export const MORE_DESCRIPTION_SEARCH_CASES: DescriptionSearchCase[] = [
  { title: 'term matching a word in the middle', description: 'Parking rent downtown', amount: '240', term: 'rent', expectedRows: 1, verified: true },
  { title: 'upper-case term on an all-caps description', description: 'ACME LOGISTICS FEE', amount: '88', term: 'logistics', expectedRows: 1, verified: true },
  { title: 'hyphenated term', description: 'Follow-up consultation', amount: '95.40', term: 'follow-up', expectedRows: 1, verified: false },
  { title: 'mid-word fragment', description: 'Maintenance contract', amount: '310', term: 'tenan', expectedRows: 1, verified: true },
];

export interface CategoryMultiPostingCase {
  title: string;
  category: Category;
  postings: { description: string; amount: string }[];
  /** Rows expected under the category filter in March (seed count + postings). */
  expectedCategoryCount: number;
  /** Category subtotal in March. */
  expectedCategoryTotal: number;
  /** March ledger total. */
  expectedLedgerTotal: number;
  verified: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function buildCase(
  title: string,
  category: Category,
  postings: { description: string; amount: string }[],
): CategoryMultiPostingCase {
  const added = postings.reduce((sum, p) => sum + Number(p.amount), 0);
  const seed = SEED.byCategory[category];
  return {
    title,
    category,
    postings,
    expectedCategoryCount: seed.count + postings.length,
    expectedCategoryTotal: round2(seed.total + added),
    expectedLedgerTotal: round2(SEED.totalPerMonth + added),
    verified: false,
  };
}

/** Several postings in the same category (default month, Mar): subtotal and ledger move by the exact sum. */
export const CATEGORY_MULTI_POSTING_CASES: CategoryMultiPostingCase[] = [
  buildCase('two Food postings accumulate in the Food subtotal', 'Food', [
    { description: 'Team lunch', amount: '47.30' },
    { description: 'Catering deposit', amount: '152.70' },
  ]),
  buildCase('three Subscriptions postings accumulate in the Subscriptions subtotal', 'Subscriptions', [
    { description: 'Design tool seat', amount: '12.99' },
    { description: 'Analytics plan', amount: '29' },
    { description: 'Storage upgrade', amount: '4.01' },
  ]),
  buildCase('a large Housing posting next to the single seeded Housing line', 'Housing', [
    { description: 'Deposit top-up', amount: '2500.55' },
  ]),
];
