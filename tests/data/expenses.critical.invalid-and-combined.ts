import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Third round of critical-scenario datasets for Expenses (follow-up to PR #100).
 * Data only: no browser logic, no spec consumes these yet.
 *
 * Complements tests/data/expenses.scenarios.ts and expenses.critical.scenarios.ts.
 * Values deliberately avoid inputs already used there (-50, 0, '   ', 1000000.00,
 * 19.999, 0.10/0.20/0.30, 250, 1e2, 100.25, 0.01, 12.50, 75.00, 1850.40, 23.75,
 * 61.20, 89.99, 149.00, 112.35, 999.99, 14.99, 10.10/20.20/30.30, 115/215/315 ...).
 *
 * Baseline: openExpensesSeeded (Math.random = 0): each month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, dated the 1st.
 *
 * `verified: false` = expectation derived from seed arithmetic / assumed app
 * behaviour only; confirm on first run before asserting it.
 */

export interface InvalidAmountCase {
  title: string;
  amount: string;
  description: string;
  /** Whether the browser's type="number" field is expected to keep the raw value. */
  fieldKeepsValue: boolean;
  /** Expected outcome: nothing is posted and the March ledger stays at the seed. */
  expectPosted: false;
  verified: boolean;
}

/** Amounts that should never change the ledger (negative, zero-like, malformed). */
export const INVALID_AMOUNT_CASES: InvalidAmountCase[] = [
  { title: 'smallest negative value', amount: '-0.01', description: 'Neg cent probe', fieldKeepsValue: true, expectPosted: false, verified: false },
  { title: 'large negative value', amount: '-99999.99', description: 'Neg large probe', fieldKeepsValue: true, expectPosted: false, verified: false },
  { title: 'explicit zero with decimals', amount: '0.00', description: 'Zero decimals probe', fieldKeepsValue: true, expectPosted: false, verified: false },
  { title: 'negative exponent notation', amount: '-1e2', description: 'Neg exponent probe', fieldKeepsValue: true, expectPosted: false, verified: false },
  { title: 'lone minus sign', amount: '-', description: 'Minus only probe', fieldKeepsValue: false, expectPosted: false, verified: false },
  { title: 'comma decimal separator', amount: '12,5', description: 'Comma probe', fieldKeepsValue: false, expectPosted: false, verified: false },
];

export interface BlankDescriptionCase {
  title: string;
  description: string;
  amount: string;
  verified: boolean;
}

/** Postings with an empty/whitespace description and a valid amount: ledger must stay at the seed if rejected. */
export const BLANK_DESCRIPTION_CASES: BlankDescriptionCase[] = [
  { title: 'empty description', description: '', amount: '47', verified: false },
  { title: 'spaces-only description', description: '     ', amount: '48', verified: false },
  { title: 'tab-only description', description: '\t', amount: '49', verified: false },
];

export interface CategoryMonthCase {
  title: string;
  category: Category;
  month: Month;
  date: string;
  description: string;
  amount: string;
  expectedCategoryCount: number;
  expectedCategoryTotal: number;
  /** Months whose ledger must remain at the seed. */
  untouched: Month[];
  verified: boolean;
}

const amountByCategory: Record<Category, string> = {
  Housing: '77.77',
  Food: '5.55',
  Transport: '33.33',
  Entertainment: '44.44',
  Health: '66.66',
  Utilities: '88.88',
  Shopping: '22.22',
  Subscriptions: '9.09',
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Category x month: a posting in Jan/Feb moves only that month's category subtotal (category filter + month selection combined). */
export const CATEGORY_MONTH_CASES: CategoryMonthCase[] = (
  [
    ['Food', 'Jan', '2026-01-20'],
    ['Transport', 'Feb', '2026-02-12'],
    ['Health', 'Jan', '2026-01-05'],
    ['Utilities', 'Feb', '2026-02-25'],
    ['Housing', 'Jan', '2026-01-28'],
    ['Subscriptions', 'Feb', '2026-02-03'],
  ] as [Category, Month, string][]
).map(([category, month, date]) => {
  const amount = amountByCategory[category];
  const seed = SEED.byCategory[category];
  return {
    title: `${category} posting in ${month} moves only ${month}`,
    category,
    month,
    date,
    description: `Cat-month ${category} ${month}`,
    amount,
    expectedCategoryCount: seed.count + 1,
    expectedCategoryTotal: round2(seed.total + Number(amount)),
    untouched: (['Jan', 'Feb', 'Mar'] as Month[]).filter((m) => m !== month),
    verified: false,
  };
});

export interface SameDayBatch {
  title: string;
  date: string;
  month: Month;
  postings: { description: string; amount: string; category: Category }[];
  expectedCount: number;
  expectedTotal: number;
}

/** Several postings on one date/month, mixed categories, including identical lines. Totals are exact two-decimal arithmetic over the seed. */
export const SAME_DAY_BATCHES: SameDayBatch[] = [
  {
    title: 'four postings on 2026-02-14 across two categories',
    date: '2026-02-14',
    month: 'Feb',
    postings: [
      { description: 'Valentine dinner', amount: '86.40', category: 'Food' },
      { description: 'Valentine dinner', amount: '86.40', category: 'Food' },
      { description: 'Flowers', amount: '34.15', category: 'Shopping' },
      { description: 'Concert tickets', amount: '120.05', category: 'Entertainment' },
    ],
    expectedCount: SEED.transactionsPerMonth + 4,
    expectedTotal: round2(SEED.totalPerMonth + 86.4 + 86.4 + 34.15 + 120.05),
  },
  {
    title: 'two postings on 2026-01-31 (end of January) in one category',
    date: '2026-01-31',
    month: 'Jan',
    postings: [
      { description: 'Year-start rent top-up', amount: '300.01', category: 'Housing' },
      { description: 'Year-start rent top-up B', amount: '299.99', category: 'Housing' },
    ],
    expectedCount: SEED.transactionsPerMonth + 2,
    expectedTotal: round2(SEED.totalPerMonth + 600),
  },
];

export interface CombinedFilterCase {
  title: string;
  category: Category;
  term: string;
  expectedRows: number;
  expectedTotal: number;
  verified: boolean;
}

/** Category filter combined with a search term over the untouched seed (March). Assumes search is case-insensitive and filters AND together. */
export const COMBINED_FILTER_CASES: CombinedFilterCase[] = [
  { title: 'Housing filter with a term from another category yields nothing', category: 'Housing', term: 'zzzz-no-match', expectedRows: 0, expectedTotal: 0, verified: false },
  { title: 'Utilities filter with the matching category word keeps its seed subtotal', category: 'Utilities', term: 'utilities', expectedRows: SEED.byCategory.Utilities.count, expectedTotal: SEED.byCategory.Utilities.total, verified: false },
  { title: 'Food filter with the date fragment keeps its seed subtotal', category: 'Food', term: '2026-03-01', expectedRows: SEED.byCategory.Food.count, expectedTotal: SEED.byCategory.Food.total, verified: false },
  { title: 'Health filter with a February-only date fragment yields nothing', category: 'Health', term: '2026-02', expectedRows: 0, expectedTotal: 0, verified: false },
];

export interface BoundaryAmountCase {
  title: string;
  amount: string;
  category: Category;
  description: string;
  expectedTotalDelta: number;
  verified: boolean;
}

/** Magnitude/precision boundaries not covered by earlier datasets (March ledger). */
export const BOUNDARY_AMOUNT_CASES: BoundaryAmountCase[] = [
  { title: 'two-decimal rounding edge 0.99', amount: '0.99', category: 'Food', description: 'Boundary 0.99', expectedTotalDelta: 0.99, verified: false },
  { title: 'just below ten thousand', amount: '9999.99', category: 'Housing', description: 'Boundary 9999.99', expectedTotalDelta: 9999.99, verified: false },
  { title: 'ten million (grouping separators)', amount: '10000000', category: 'Shopping', description: 'Boundary 10M', expectedTotalDelta: 10000000, verified: false },
  { title: 'leading zeros are normalised', amount: '007.50', category: 'Transport', description: 'Boundary leading zeros', expectedTotalDelta: 7.5, verified: false },
  { title: 'trailing zeros are normalised', amount: '3.100', category: 'Subscriptions', description: 'Boundary trailing zeros', expectedTotalDelta: 3.1, verified: false },
];
