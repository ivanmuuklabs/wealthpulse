import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Additional critical-scenario datasets for Expenses. Data only: no browser logic.
 *
 * Complements tests/data/expenses.scenarios.ts. Inputs here are NOT used by
 * tests/expenses.add.spec.ts, expenses.add.controls.gaps.spec.ts,
 * expenses.negative.spec.ts, expenses.search.filter.spec.ts or the existing
 * datasets (which already use 1000000.00, 19.999, 0.10, 0.20, 250, 1e2, 100.25,
 * 0.01, 12.50, 40.50/59.50, 0.30, 75.00, month-boundary dates, 2026-02-20,
 * 2026-03-28, 2026-04-10).
 *
 * Baseline: openExpensesSeeded (Math.random = 0) -> every month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, all dated
 * the 1st. Form default date is 2026-03-15 (Mar).
 *
 * `verified: true` means the behaviour is already observed by an existing passing
 * kind of test (same mechanism, new value). `verified: false` means the expectation
 * is derived from seed arithmetic only and must be confirmed on first run.
 */

export interface CategoryPostingCase {
  title: string;
  category: Category;
  description: string;
  amount: string;
  /** Rows expected under the category filter once posted (seed count + 1). */
  expectedCategoryCount: number;
  /** Category subtotal once posted. */
  expectedCategoryTotal: number;
  /** March ledger total once posted. */
  expectedLedgerTotal: number;
  verified: boolean;
}

/** One posting per category: its filtered subtotal and the ledger total move by exactly the amount. */
const CATEGORY_AMOUNTS: Record<Category, string> = {
  Housing: '1850.40',
  Food: '23.75',
  Transport: '61.20',
  Entertainment: '89.99',
  Health: '149.00',
  Utilities: '112.35',
  Shopping: '999.99',
  Subscriptions: '14.99',
};

export const CATEGORY_POSTING_CASES: CategoryPostingCase[] = (
  Object.keys(CATEGORY_AMOUNTS) as Category[]
).map((category) => {
  const amount = CATEGORY_AMOUNTS[category];
  const seed = SEED.byCategory[category];
  return {
    title: `${category} posting updates its subtotal and the ledger total`,
    category,
    description: `Critical ${category} posting`,
    amount,
    expectedCategoryCount: seed.count + 1,
    expectedCategoryTotal: Math.round((seed.total + Number(amount)) * 100) / 100,
    expectedLedgerTotal: Math.round((SEED.totalPerMonth + Number(amount)) * 100) / 100,
    verified: false,
  };
});

export interface MidMonthPeriodCase {
  title: string;
  date: string;
  visibleIn: Month;
  description: string;
  amount: string;
  /** Months that must stay at the seed baseline after posting. */
  untouched: Month[];
  verified: boolean;
}

/** Mid-month and first-of-February dates, with isolation of the other periods. */
export const MID_MONTH_PERIOD_CASES: MidMonthPeriodCase[] = [
  { title: 'mid January', date: '2026-01-15', visibleIn: 'Jan', description: 'Jan 15 booking', amount: '115', untouched: ['Feb', 'Mar'], verified: true },
  { title: 'first day of February', date: '2026-02-01', visibleIn: 'Feb', description: 'Feb 1 booking', amount: '21', untouched: ['Jan', 'Mar'], verified: true },
  { title: 'mid February', date: '2026-02-15', visibleIn: 'Feb', description: 'Feb 15 booking', amount: '215', untouched: ['Jan', 'Mar'], verified: true },
  { title: 'explicit default-month date (15 March)', date: '2026-03-15', visibleIn: 'Mar', description: 'Mar 15 booking', amount: '315', untouched: ['Jan', 'Feb'], verified: true },
];

export interface CrossPeriodBatch {
  title: string;
  postings: { description: string; amount: string; date: string; month: Month }[];
}

/** One posting per selectable month: each month moves only by its own amount. */
export const CROSS_PERIOD_BATCHES: CrossPeriodBatch[] = [
  {
    title: 'one posting in each of Jan, Feb and Mar',
    postings: [
      { description: 'Quarter Jan', amount: '10.10', date: '2026-01-10', month: 'Jan' },
      { description: 'Quarter Feb', amount: '20.20', date: '2026-02-10', month: 'Feb' },
      { description: 'Quarter Mar', amount: '30.30', date: '2026-03-10', month: 'Mar' },
    ],
  },
];

export interface DescriptionSearchCase {
  title: string;
  /** Posted first, then searched. */
  description: string;
  amount: string;
  term: string;
  expectedRows: number;
  verified: boolean;
}

/** Search over freshly posted lines (partial, case variants, trailing text). Each posts one line, so expected rows are exact. */
export const DESCRIPTION_SEARCH_CASES: DescriptionSearchCase[] = [
  { title: 'partial word match', description: 'Consulting retainer Q4', amount: '480', term: 'retain', expectedRows: 1, verified: true },
  { title: 'upper-case term matches mixed-case description', description: 'Office Supplies Depot', amount: '64.10', term: 'SUPPLIES', expectedRows: 1, verified: true },
  { title: 'term spanning a space inside the description', description: 'Cloud hosting invoice', amount: '215', term: 'hosting inv', expectedRows: 1, verified: false },
];

export interface SeedSearchCase {
  title: string;
  term: string;
  expectedRows: number;
  expectedTotal: number;
  verified: boolean;
}

/** Searches over the untouched seed; counts/totals derived from SEED (all seeded lines are dated the 1st). */
export const SEED_SEARCH_CASES: SeedSearchCase[] = [
  { title: 'date fragment matching every seeded March line', term: '2026-03-01', expectedRows: SEED.transactionsPerMonth, expectedTotal: SEED.totalPerMonth, verified: false },
  { title: 'month fragment that exists only in another period', term: '2026-02', expectedRows: 0, expectedTotal: 0, verified: false },
  { title: 'category name in lower case (Utilities)', term: 'utilities', expectedRows: SEED.byCategory.Utilities.count, expectedTotal: SEED.byCategory.Utilities.total, verified: false },
  { title: 'category name in upper case (SHOPPING)', term: 'SHOPPING', expectedRows: SEED.byCategory.Shopping.count, expectedTotal: SEED.byCategory.Shopping.total, verified: false },
];
