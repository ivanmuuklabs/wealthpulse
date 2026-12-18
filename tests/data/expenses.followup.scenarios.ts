import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Follow-up critical-scenario datasets for Expenses. Data only: no browser logic.
 *
 * Complements tests/data/expenses.scenarios.ts and tests/data/expenses.critical.scenarios.ts.
 * Targets behaviours those datasets and the existing specs do not exercise:
 * budget boundary values, posting while a filter is active, sort order after a
 * posting, display rounding of sub-cent / unusual numeric input, description
 * whitespace, and period-scoped search of identical descriptions.
 *
 * Inputs deliberately avoid values already used elsewhere (1000000.00, 19.999, 0.10,
 * 0.20, 0.30, 250, 1e2, 100, 200, 100.25, 0.01, 12.50, 40.50, 59.50, 75, 33.33, 60,
 * 45, 50, 80, 1850.40, 23.75, 61.20, 89.99, 149.00, 112.35, 999.99, 14.99, 115, 21,
 * 215, 315, 10.10, 20.20, 30.30, 480, 64.10).
 *
 * Baseline: openExpensesSeeded (Math.random = 0): every month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, all dated
 * the 1st. Entertainment is seeded at 20.00 against a 200.00 budget (see
 * tests/expenses.reconciliation.spec.ts).
 *
 * `verified: true` = same mechanism already asserted by an existing passing spec.
 * `verified: false` = derived from seed arithmetic / source reading only; confirm
 * on first run before asserting. Nothing here has been executed.
 */

export interface BudgetBoundaryCase {
  title: string;
  category: 'Entertainment';
  description: string;
  amount: string;
  /** Category spend after posting (seed 20.00 + amount). */
  expectedSpent: number;
  budget: number;
  /** Text fragment expected on the Budgets card for the spend line. */
  expectedSpendText: string;
  verified: boolean;
}

/** Amounts that land exactly on, one cent under and one cent over the 200.00 Entertainment budget. */
export const BUDGET_BOUNDARY_CASES: BudgetBoundaryCase[] = [
  { title: 'lands exactly on the budget', category: 'Entertainment', description: 'Budget exact hit', amount: '180', expectedSpent: 200, budget: 200, expectedSpendText: '$200.00 of $200.00', verified: false },
  { title: 'one cent under the budget', category: 'Entertainment', description: 'Budget one cent under', amount: '179.99', expectedSpent: 199.99, budget: 200, expectedSpendText: '$199.99 of $200.00', verified: false },
  { title: 'one cent over the budget', category: 'Entertainment', description: 'Budget one cent over', amount: '180.01', expectedSpent: 200.01, budget: 200, expectedSpendText: '$200.01 of $200.00', verified: false },
];

export interface FilteredPostingCase {
  title: string;
  /** Category filter applied BEFORE posting. */
  activeFilter: Category;
  posting: { description: string; amount: string; category: Category };
  /** Whether the new line must appear under the active filter. */
  visibleUnderFilter: boolean;
  /** Rows shown under the filter after posting. */
  expectedRows: number;
  /** Footer total under the filter after posting. */
  expectedTotal: number;
  verified: boolean;
}

/** Posting while a category filter is active: matching postings show up, others stay hidden but still count in the ledger. */
export const FILTERED_POSTING_CASES: FilteredPostingCase[] = [
  {
    title: 'posting in a different category than the active filter stays hidden',
    activeFilter: 'Housing',
    posting: { description: 'Filtered-out Food line', amount: '7.77', category: 'Food' },
    visibleUnderFilter: false,
    expectedRows: SEED.byCategory.Housing.count,
    expectedTotal: SEED.byCategory.Housing.total,
    verified: false,
  },
  {
    title: 'posting in the active filter category appears and moves the filtered total',
    activeFilter: 'Health',
    posting: { description: 'Filtered-in Health line', amount: '37.45', category: 'Health' },
    visibleUnderFilter: true,
    expectedRows: SEED.byCategory.Health.count + 1,
    expectedTotal: Math.round((SEED.byCategory.Health.total + 37.45) * 100) / 100,
    verified: false,
  },
];

export interface SortAfterPostingCase {
  title: string;
  column: 'Amount' | 'Date';
  posting: { description: string; amount: string; date?: string };
  /** Text expected in the first Amount/Date cell after the sort click(s). */
  expectedFirstCell: string;
  /** Number of header clicks needed to reach the expected order from the default. */
  clicks: number;
  verified: boolean;
}

/** A fresh posting must take its place in the sort order without a reload. */
export const SORT_AFTER_POSTING_CASES: SortAfterPostingCase[] = [
  { title: 'new largest amount tops the Amount sort', column: 'Amount', posting: { description: 'Largest line', amount: '2500.50' }, expectedFirstCell: '-$2,500.50', clicks: 1, verified: false },
  { title: 'new earliest date leads the oldest-first Date sort', column: 'Date', posting: { description: 'Earliest March line', amount: '9', date: '2026-03-02' }, expectedFirstCell: '2026-03-01', clicks: 1, verified: false },
];

export interface NumericDisplayCase {
  title: string;
  amount: string;
  /** Cell text expected in the Amount column. */
  expectedCell: string;
  /** Delta expected on the March total. */
  expectedTotalDelta: number;
  verified: boolean;
}

/** Rounding and formatting of unusual but valid number-input values. */
export const NUMERIC_DISPLAY_CASES: NumericDisplayCase[] = [
  { title: 'leading-dot decimal', amount: '.5', expectedCell: '-$0.50', expectedTotalDelta: 0.5, verified: false },
  { title: 'leading zeros', amount: '007.25', expectedCell: '-$7.25', expectedTotalDelta: 7.25, verified: false },
  { title: 'three-decimal value rounds for display', amount: '2.675', expectedCell: '-$2.68', expectedTotalDelta: 2.675, verified: false },
  { title: 'near-million value keeps separators', amount: '9999999.99', expectedCell: '-$9,999,999.99', expectedTotalDelta: 9999999.99, verified: false },
];

export interface DescriptionWhitespaceCase {
  title: string;
  /** Raw text typed into the field. */
  typed: string;
  /** Accessible cell name the row is expected to have (browser collapses surrounding whitespace in the accessible name). */
  expectedCellName: string;
  verified: boolean;
}

/** Surrounding/inner whitespace on an otherwise valid description. */
export const DESCRIPTION_WHITESPACE_CASES: DescriptionWhitespaceCase[] = [
  { title: 'leading and trailing spaces', typed: '  Padded vendor  ', expectedCellName: 'Padded vendor', verified: false },
  { title: 'inner double space', typed: 'Double  space vendor', expectedCellName: 'Double space vendor', verified: false },
];

export interface SamePeriodDuplicateSearchCase {
  title: string;
  description: string;
  amount: string;
  /** One posting per listed month, same description. */
  postings: { month: Month; date: string }[];
  /** Month where the search runs and rows expected there. */
  searchIn: Month;
  expectedRows: number;
  verified: boolean;
}

/** Same description booked in two periods: search must stay scoped to the selected month. */
export const CROSS_PERIOD_SEARCH_CASES: SamePeriodDuplicateSearchCase[] = [
  {
    title: 'identical description in Jan and Mar is found only in the searched month',
    description: 'Recurring licence fee',
    amount: '17.40',
    postings: [
      { month: 'Jan', date: '2026-01-20' },
      { month: 'Mar', date: '2026-03-20' },
    ],
    searchIn: 'Jan',
    expectedRows: 1,
    verified: false,
  },
];
