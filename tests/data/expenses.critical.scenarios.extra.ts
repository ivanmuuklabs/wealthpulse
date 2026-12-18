import type { Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Extra critical-scenario datasets for Expenses. Data only: no browser logic, no spec consumes it yet.
 *
 * Complements tests/data/expenses.scenarios.ts and tests/data/expenses.critical.scenarios.ts.
 * Values deliberately differ from those already used there (descriptions, amounts and dates).
 *
 * Baseline: openExpensesSeeded (Math.random = 0) -> every month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, all dated the 1st.
 *
 * `verified: false` everywhere: none of these entries has been executed. They reuse the
 * mechanisms of existing cases (posting with date, description search, repeated postings)
 * with new values, but expectations come from seed arithmetic and must be confirmed on first run.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface ExtraPeriodCase {
  title: string;
  date: string;
  visibleIn: Month;
  description: string;
  amount: string;
  untouched: Month[];
  expectedTotal: number;
  verified: boolean;
}

/** Mid-month dates not used by existing datasets (existing: 01-15, 02-01, 02-15, 03-15, 02-20, 03-28, 04-10). */
export const EXTRA_PERIOD_CASES: ExtraPeriodCase[] = [
  { title: 'January 20', date: '2026-01-20', visibleIn: 'Jan', description: 'Jan 20 insurance premium', amount: '320.55', untouched: ['Feb', 'Mar'], expectedTotal: round2(SEED.totalPerMonth + 320.55), verified: false },
  { title: 'February 10', date: '2026-02-10', visibleIn: 'Feb', description: 'Feb 10 car service', amount: '445.80', untouched: ['Jan', 'Mar'], expectedTotal: round2(SEED.totalPerMonth + 445.8), verified: false },
  { title: 'March 10', date: '2026-03-10', visibleIn: 'Mar', description: 'Mar 10 school fees', amount: '780.25', untouched: ['Jan', 'Feb'], expectedTotal: round2(SEED.totalPerMonth + 780.25), verified: false },
];

export interface ExtraSearchCase {
  title: string;
  description: string;
  amount: string;
  term: string;
  expectedRows: number;
  expectedTotal: number;
  verified: boolean;
}

/** Search over one freshly posted line; expected rows/total are exact because only that line matches. */
export const EXTRA_SEARCH_CASES: ExtraSearchCase[] = [
  { title: 'lower-case term matches upper-case description', description: 'ANNUAL INSURANCE PREMIUM', amount: '1200.50', term: 'insurance', expectedRows: 1, expectedTotal: 1200.5, verified: false },
  { title: 'term at the end of the description', description: 'Gym membership renewal', amount: '39.90', term: 'renewal', expectedRows: 1, expectedTotal: 39.9, verified: false },
  { title: 'description containing an ampersand', description: 'Cafe & Bakery tab', amount: '27.45', term: '& bakery', expectedRows: 1, expectedTotal: 27.45, verified: false },
  { title: 'description containing digits', description: 'Invoice 2026-0417 plumbing', amount: '158.00', term: '0417', expectedRows: 1, expectedTotal: 158, verified: false },
];

export interface RepeatedPostingCase {
  title: string;
  description: string;
  amounts: string[];
  expectedRows: number;
  expectedTotal: number;
  verified: boolean;
}

/** The same description posted several times: every posting is its own row and the total is their sum. */
export const REPEATED_POSTING_CASES: RepeatedPostingCase[] = [
  { title: 'same description posted twice', description: 'Weekly farmers market', amounts: ['42.15', '37.85'], expectedRows: 2, expectedTotal: 80, verified: false },
  { title: 'same description posted three times', description: 'Parking garage', amounts: ['12.00', '12.00', '8.50'], expectedRows: 3, expectedTotal: 32.5, verified: false },
];

export interface ExtraAmountCase {
  title: string;
  description: string;
  amount: string;
  expectedLedgerTotal: number;
  verified: boolean;
}

/** Amounts not used by existing datasets (existing: 1000000.00, 19.999, 0.10, 0.20, 250, 1e2, 100.25, 0.01, 12.50, 0.30, 75.00, and category amounts). */
export const EXTRA_AMOUNT_CASES: ExtraAmountCase[] = [
  { title: 'just under one dollar', description: 'Amount 0.99', amount: '0.99', expectedLedgerTotal: round2(SEED.totalPerMonth + 0.99), verified: false },
  { title: 'repeating decimals (33.33)', description: 'Amount 33.33', amount: '33.33', expectedLedgerTotal: round2(SEED.totalPerMonth + 33.33), verified: false },
  { title: 'five-digit amount with one decimal', description: 'Amount 12345.6', amount: '12345.6', expectedLedgerTotal: round2(SEED.totalPerMonth + 12345.6), verified: false },
];

export interface ExtraRejectedCase {
  title: string;
  description: string;
  amount: string;
  verified: boolean;
}

/** Inputs expected to be rejected (form stays open, nothing added). Rejection behaviour for each value is unconfirmed. */
export const EXTRA_REJECTED_CASES: ExtraRejectedCase[] = [
  { title: 'negative amount', description: 'Negative amount case', amount: '-45.00', verified: false },
  { title: 'zero amount', description: 'Zero amount case', amount: '0', verified: false },
  { title: 'non-numeric amount', description: 'Text amount case', amount: 'abc', verified: false },
];
