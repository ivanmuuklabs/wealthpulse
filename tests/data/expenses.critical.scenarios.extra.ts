import type { Month } from '../pages/ExpensesPage';
import type { MidMonthPeriodCase, DescriptionSearchCase } from './expenses.critical.scenarios';
import { SEED } from '../helpers/expensesSetup';

/**
 * Extra critical-scenario datasets for Expenses. Data only: no browser logic.
 *
 * Reuses the shapes of MidMonthPeriodCase / DescriptionSearchCase so they can be
 * consumed by the same loops as expenses.happy.critical.spec.ts (concatenate with
 * the existing arrays). Values avoid inputs already present in
 * expenses.scenarios.ts and expenses.critical.scenarios.ts.
 *
 * Baseline: openExpensesSeeded -> every month holds SEED.transactionsPerMonth
 * transactions totalling SEED.totalPerMonth, all dated the 1st.
 *
 * `verified: true` = same mechanism as an already-verified dataset entry with a new value.
 * `verified: false` = derived from arithmetic/assumption only; confirm on first run.
 */

/** Further mid-month postings with different days and amounts, isolating the other months. */
export const EXTRA_MID_MONTH_PERIOD_CASES: MidMonthPeriodCase[] = [
  { title: 'January 20th', date: '2026-01-20', visibleIn: 'Jan', description: 'Jan 20 booking', amount: '120', untouched: ['Feb', 'Mar'], verified: true },
  { title: 'February 10th', date: '2026-02-10', visibleIn: 'Feb', description: 'Feb 10 booking', amount: '210', untouched: ['Jan', 'Mar'], verified: true },
  { title: 'March 10th', date: '2026-03-10', visibleIn: 'Mar', description: 'Mar 10 booking', amount: '310', untouched: ['Jan', 'Feb'], verified: true },
  { title: 'February 14th with cents', date: '2026-02-14', visibleIn: 'Feb', description: 'Feb 14 booking', amount: '142.50', untouched: ['Jan', 'Mar'], verified: false },
];

/** Search over freshly posted lines: lower-case, trailing word, digits and prefix terms. */
export const EXTRA_DESCRIPTION_SEARCH_CASES: DescriptionSearchCase[] = [
  { title: 'lower-case term matches mixed-case description', description: 'Annual Insurance Premium', amount: '730', term: 'premium', expectedRows: 1, verified: true },
  { title: 'prefix of the first word', description: 'Warehouse rent December', amount: '1320', term: 'ware', expectedRows: 1, verified: true },
  { title: 'term matching the last word', description: 'Quarterly tax filing', amount: '275.30', term: 'filing', expectedRows: 1, verified: true },
  { title: 'digits inside the description', description: 'Invoice 20481 settlement', amount: '905', term: '20481', expectedRows: 1, verified: false },
];

export interface MultiPostingMonthCase {
  title: string;
  month: Month;
  postings: { description: string; amount: string; date: string }[];
  expectedCount: number;
  expectedTotal: number;
}

/** Several postings in the same month accumulate exactly; other months stay at seed. */
export const MULTI_POSTING_MONTH_CASES: MultiPostingMonthCase[] = [
  {
    title: 'two mid-February postings accumulate in Feb',
    month: 'Feb',
    postings: [
      { description: 'Feb accrual A', amount: '33.25', date: '2026-02-12' },
      { description: 'Feb accrual B', amount: '66.75', date: '2026-02-18' },
    ],
    expectedCount: SEED.transactionsPerMonth + 2,
    expectedTotal: SEED.totalPerMonth + 100,
  },
  {
    title: 'three January postings on different days accumulate in Jan',
    month: 'Jan',
    postings: [
      { description: 'Jan accrual A', amount: '11', date: '2026-01-05' },
      { description: 'Jan accrual B', amount: '22', date: '2026-01-15' },
      { description: 'Jan accrual C', amount: '33', date: '2026-01-25' },
    ],
    expectedCount: SEED.transactionsPerMonth + 3,
    expectedTotal: SEED.totalPerMonth + 66,
  },
];
