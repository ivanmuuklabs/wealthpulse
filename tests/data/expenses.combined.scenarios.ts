import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Combined-state critical datasets for Expenses (PR #136 follow-up). Data only: no browser logic.
 *
 * Complements expenses.scenarios.ts, expenses.critical.scenarios.ts and
 * expenses.followup.scenarios.ts. Those cover single-control behaviour; these cover
 * CONTROLS ACTING TOGETHER after a posting: search + category filter, filter + period,
 * split postings reaching a budget, and the singular/plural transaction label.
 *
 * Inputs avoid values already used in the other datasets and specs (e.g. 1000000.00,
 * 19.999, 0.10/0.20/0.30, 250, 100.25, 0.01, 12.50, 40.50, 59.50, 75, 33.33, 1850.40,
 * 23.75, 61.20, 89.99, 149.00, 112.35, 999.99, 14.99, 180, 179.99, 180.01, 7.77, 37.45,
 * 17.40, 2500.50, 480, 64.10, 10.10/20.20/30.30).
 *
 * Baseline: openExpensesSeeded (Math.random = 0): every month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, all dated the 1st.
 * Entertainment is seeded at 20.00 against a 200.00 budget. Form default date is 2026-03-15.
 *
 * `verified: false` = derived from seed arithmetic and source reading only; nothing here
 * has been executed. Confirm on first run before asserting.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface SearchFilterPostingCase {
  title: string;
  /** Category filter applied before posting. */
  activeFilter: Category;
  /** Search term applied before posting (must not match any seeded line). */
  searchTerm: string;
  posting: { description: string; amount: string; category: Category };
  /** Rows expected once the posting is saved (search AND filter both apply). */
  expectedRows: number;
  expectedTotal: number;
  verified: boolean;
}

/** Search AND category filter must both apply to a line posted while they are active. */
export const SEARCH_FILTER_POSTING_CASES: SearchFilterPostingCase[] = [
  {
    title: 'posting that matches both the search and the filter is listed',
    activeFilter: 'Food',
    searchTerm: 'bakery',
    posting: { description: 'Bakery morning run', amount: '4.35', category: 'Food' },
    expectedRows: 1,
    expectedTotal: 4.35,
    verified: false,
  },
  {
    title: 'posting that matches the search but not the filter stays hidden',
    activeFilter: 'Food',
    searchTerm: 'bakery',
    posting: { description: 'Bakery van repair', amount: '410.15', category: 'Transport' },
    expectedRows: 0,
    expectedTotal: 0,
    verified: false,
  },
];

export interface FilterPeriodPostingCase {
  title: string;
  activeFilter: Category;
  month: Month;
  posting: { description: string; amount: string; category: Category; date: string };
  /** Rows / total under the filter in the posted month after posting. */
  expectedRows: number;
  expectedTotal: number;
  /** Month that must keep its seeded filtered figures. */
  untouchedMonth: Month;
  verified: boolean;
}

/** Category filter + period: the posting lands only in its own month and keeps the filter. */
export const FILTER_PERIOD_POSTING_CASES: FilterPeriodPostingCase[] = [
  {
    title: 'Housing posting in February moves only the February filtered view',
    activeFilter: 'Housing',
    month: 'Feb',
    posting: { description: 'Feb rent adjustment', amount: '55.55', category: 'Housing', date: '2026-02-12' },
    expectedRows: SEED.byCategory.Housing.count + 1,
    expectedTotal: round2(SEED.byCategory.Housing.total + 55.55),
    untouchedMonth: 'Jan',
    verified: false,
  },
  {
    title: 'Utilities posting in January moves only the January filtered view',
    activeFilter: 'Utilities',
    month: 'Jan',
    posting: { description: 'Jan water surcharge', amount: '13.37', category: 'Utilities', date: '2026-01-22' },
    expectedRows: SEED.byCategory.Utilities.count + 1,
    expectedTotal: round2(SEED.byCategory.Utilities.total + 13.37),
    untouchedMonth: 'Mar',
    verified: false,
  },
];

export interface SplitBudgetCase {
  title: string;
  category: 'Entertainment';
  postings: { description: string; amount: string }[];
  /** Spend line expected on the Budgets card once all postings are saved. */
  expectedSpendText: string;
  verified: boolean;
}

/** Several postings add up to the budget exactly (20.00 seed + 90.05 + 89.95 = 200.00). */
export const SPLIT_BUDGET_CASES: SplitBudgetCase[] = [
  {
    title: 'two postings together land exactly on the Entertainment budget',
    category: 'Entertainment',
    postings: [
      { description: 'Split budget part A', amount: '90.05' },
      { description: 'Split budget part B', amount: '89.95' },
    ],
    expectedSpendText: '$200.00 of $200.00',
    verified: false,
  },
];

export interface CountLabelCase {
  title: string;
  /** Search term shared by every posting (must not match seeded lines). */
  term: string;
  postings: { description: string; amount: string; category: Category }[];
  expectedRows: number;
  /** Exact text of the transaction counter. */
  expectedCountLabel: string;
  expectedTotal: number;
  verified: boolean;
}

/** Singular/plural counter and float-sensitive footer total after posting then searching. */
export const COUNT_LABEL_CASES: CountLabelCase[] = [
  {
    title: 'one matching posting shows a singular counter',
    term: 'Omega-solo',
    postings: [{ description: 'Omega-solo charge', amount: '8.88', category: 'Shopping' }],
    expectedRows: 1,
    expectedCountLabel: '1 transaction',
    expectedTotal: 8.88,
    verified: false,
  },
  {
    title: 'three matching postings show a plural counter and exact total',
    term: 'Zeta-batch',
    postings: [
      { description: 'Zeta-batch one', amount: '1.11', category: 'Food' },
      { description: 'Zeta-batch two', amount: '2.22', category: 'Transport' },
      { description: 'Zeta-batch three', amount: '3.33', category: 'Subscriptions' },
    ],
    expectedRows: 3,
    expectedCountLabel: '3 transactions',
    expectedTotal: 6.66,
    verified: false,
  },
];
