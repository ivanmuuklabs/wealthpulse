import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Fourth round of critical-scenario datasets for Expenses (follow-up to PR #124).
 * Data only: no browser logic, no spec consumes these yet. Not compiled or executed.
 *
 * Complements tests/data/expenses.scenarios.ts, expenses.critical.scenarios.ts and
 * expenses.critical.invalid-and-combined.ts (PR #124). Focus: behaviours those files
 * do not model - repeated postings accumulating in ONE category, floating-point sums
 * over many small postings, identical lines in different months, and search + category
 * filter applied to freshly posted lines.
 *
 * Baseline: openExpensesSeeded (Math.random = 0): each month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, dated the 1st.
 * The form defaults to 2026-03-15 (Mar).
 *
 * `verified: false` = expectation derived from seed arithmetic / assumed app behaviour;
 * confirm on first run before asserting it.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface CategoryAccumulationCase {
  title: string;
  category: Category;
  postings: { description: string; amount: string }[];
  expectedCategoryCount: number;
  expectedCategoryTotal: number;
  expectedLedgerTotal: number;
  verified: boolean;
}

/** Several postings in the same category (March): subtotal and ledger total move by the exact sum. */
const accumulation = (category: Category, amounts: string[]): CategoryAccumulationCase => {
  const sum = amounts.reduce((acc, a) => acc + Number(a), 0);
  return {
    title: `${amounts.length} postings in ${category} accumulate in its subtotal`,
    category,
    postings: amounts.map((amount, i) => ({ description: `Accum ${category} ${i + 1}`, amount })),
    expectedCategoryCount: SEED.byCategory[category].count + amounts.length,
    expectedCategoryTotal: round2(SEED.byCategory[category].total + sum),
    expectedLedgerTotal: round2(SEED.totalPerMonth + sum),
    verified: false,
  };
};

export const CATEGORY_ACCUMULATION_CASES: CategoryAccumulationCase[] = [
  accumulation('Food', ['4.35', '6.65', '13.00']),
  accumulation('Housing', ['410.10', '589.90']),
  accumulation('Entertainment', ['17.17', '17.17', '17.17', '17.17']),
];

export interface RoundingBatch {
  title: string;
  category: Category;
  amounts: string[];
  /** Exact decimal total of the batch (computed to two decimals). */
  expectedBatchSum: number;
  expectedCount: number;
  expectedLedgerTotal: number;
  verified: boolean;
}

const rounding = (title: string, category: Category, amounts: string[]): RoundingBatch => {
  const sum = round2(amounts.reduce((acc, a) => acc + Number(a), 0));
  return {
    title,
    category,
    amounts,
    expectedBatchSum: sum,
    expectedCount: SEED.transactionsPerMonth + amounts.length,
    expectedLedgerTotal: round2(SEED.totalPerMonth + sum),
    verified: false,
  };
};

/** Many small postings whose naive binary-float sum drifts; the displayed total must still be exact to the cent. */
export const ROUNDING_BATCHES: RoundingBatch[] = [
  rounding('ten postings of 0.11 total 1.10', 'Food', Array(10).fill('0.11')),
  rounding('three postings of 0.07 total 0.21', 'Subscriptions', Array(3).fill('0.07')),
  rounding('mixed 33.33 x3 plus 0.01 total 100.00', 'Shopping', ['33.33', '33.33', '33.33', '0.01']),
];

export interface CrossMonthDuplicateCase {
  title: string;
  description: string;
  amount: string;
  category: Category;
  postings: { date: string; month: Month }[];
  /** Month ledgers that must stay at the seed baseline. */
  untouched: Month[];
  verified: boolean;
}

/** Identical line posted into two different months: each month gains exactly one row. */
export const CROSS_MONTH_DUPLICATE_CASES: CrossMonthDuplicateCase[] = [
  {
    title: 'same description and amount in Jan and Feb leave March untouched',
    description: 'Recurring gym fee',
    amount: '39.90',
    category: 'Health',
    postings: [
      { date: '2026-01-18', month: 'Jan' },
      { date: '2026-02-18', month: 'Feb' },
    ],
    untouched: ['Mar'],
    verified: false,
  },
  {
    title: 'same description and amount in Feb and Mar leave January untouched',
    description: 'Recurring streaming plan',
    amount: '15.49',
    category: 'Subscriptions',
    postings: [
      { date: '2026-02-22', month: 'Feb' },
      { date: '2026-03-22', month: 'Mar' },
    ],
    untouched: ['Jan'],
    verified: false,
  },
];

export interface PostedFilterCase {
  title: string;
  /** Line posted first (March, default date). */
  description: string;
  amount: string;
  category: Category;
  /** Category filter applied after posting. */
  filterCategory: Category;
  term: string;
  expectedRows: number;
  expectedTotal: number;
  verified: boolean;
}

/** Search + category filter over a freshly posted line; AND semantics assumed. */
export const POSTED_FILTER_CASES: PostedFilterCase[] = [
  {
    title: 'posted line is found with its own category filter and a partial term',
    description: 'Dental checkup copay',
    amount: '55.25',
    category: 'Health',
    filterCategory: 'Health',
    term: 'dental',
    expectedRows: 1,
    expectedTotal: 55.25,
    verified: false,
  },
  {
    title: 'posted line is hidden when another category filter is active',
    description: 'Dental checkup copay',
    amount: '55.25',
    category: 'Health',
    filterCategory: 'Food',
    term: 'dental',
    expectedRows: 0,
    expectedTotal: 0,
    verified: false,
  },
  {
    title: 'upper-case term matches a posted mixed-case line within its category',
    description: 'Monthly Bus Pass',
    amount: '72.00',
    category: 'Transport',
    filterCategory: 'Transport',
    term: 'BUS PASS',
    expectedRows: 1,
    expectedTotal: 72,
    verified: false,
  },
];

export interface PaddedDescriptionCase {
  title: string;
  /** Raw text typed into the description field. */
  description: string;
  amount: string;
  /** Text expected to be searchable/visible, assuming surrounding whitespace is not significant. */
  searchTerm: string;
  expectedRows: number;
  verified: boolean;
}

/** Valid descriptions padded with whitespace: must post (not be treated as blank) and remain findable. */
export const PADDED_DESCRIPTION_CASES: PaddedDescriptionCase[] = [
  { title: 'leading and trailing spaces around text', description: '   Padded vendor   ', amount: '18.80', searchTerm: 'Padded vendor', expectedRows: 1, verified: false },
  { title: 'inner multiple spaces preserved as typed', description: 'Two  spaces vendor', amount: '19.90', searchTerm: 'Two', expectedRows: 1, verified: false },
];
