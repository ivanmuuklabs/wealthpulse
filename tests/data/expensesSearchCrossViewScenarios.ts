import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

/**
 * Datasets for Expenses behaviours NOT covered by the existing data files
 * (expensesScenarios.ts, expensesPeriodFilterScenarios.ts, expensesBoundaryScenarios.ts)
 * or by the current expenses specs:
 *   1. What the search box does and does not match (date, amount, literal text, spaces).
 *   2. A posting's effect on the other tabs per period (Budgets / Charts), including
 *      a period isolation check and out-of-range dates.
 *   3. Local filter state when leaving the tab.
 *
 * Baseline (tests/helpers/expensesSetup.ts SEED, Math.random stubbed to 0): each month
 * Jan-Mar holds 15 lines dated the 1st / $1,382.00. With the stub, seeded descriptions are
 * the FIRST entry of each category list in src/App.jsx: Housing "Rent payment",
 * Food "Whole Foods" x2, Transport "Gas station" x2, Entertainment "Movie tickets" x2,
 * Health "Pharmacy" x2, Utilities "Electric bill" x2, Shopping "Amazon order" x2,
 * Subscriptions "Netflix" x2. Monthly income is $6,500.
 *
 * Expected values are derived from reading src/App.jsx (ExpensesTab filter, getMonthTransactions,
 * DashboardTab, BudgetsTab) and the seed; NOT executed. Data only: no spec consumes this file yet.
 */

/** Period button labels used by the app (MonthButton). */
export type Month = 'Jan' | 'Feb' | 'Mar';

/* ------------------------------------------------------------------ */
/* 1. Search semantics                                                 */
/* ------------------------------------------------------------------ */

export interface SearchSemanticsScenario {
  id: string;
  purpose: string;
  /** Lines posted first (form default period is Mar unless `date` says otherwise). */
  inputs: (ExpenseInput & { category: ExpenseCategory; date?: string })[];
  month: Month;
  /** Typed into the search box exactly as written (no trimming applied by the test). */
  searchTerm: string;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

export const SEARCH_SEMANTICS_SCENARIOS: SearchSemanticsScenario[] = [
  {
    id: 'srch-full-date-matches-every-seeded-line',
    purpose: 'a full date typed in search matches every line dated that day (search covers the date column)',
    inputs: [],
    month: 'Mar',
    searchTerm: '2026-03-01',
    expectedRows: 15,
    expectedTotal: 1382,
    note: 'All seeded lines are dated the 1st under the Math.random stub.',
  },
  {
    id: 'srch-amount-is-not-searchable',
    purpose: 'the posted amount is not a search field: searching "123.45" finds nothing',
    inputs: [{ description: 'Consulting fee', amount: '123.45', category: 'Shopping' }],
    month: 'Mar',
    searchTerm: '123.45',
    expectedRows: 0,
    expectedTotal: 0,
    note: 'Filter matches description, category and date only (ExpensesTab). Whether amount SHOULD be searchable is an unconfirmed product decision. Total text for an empty result is unverified.',
  },
  {
    id: 'srch-regex-characters-are-literal',
    purpose: 'regex metacharacters in the term are matched literally, not as a pattern',
    inputs: [{ description: 'Fee (A+B) [x]', amount: '14.00', category: 'Food' }],
    month: 'Mar',
    searchTerm: '(a+b)',
    expectedRows: 1,
    expectedTotal: 14,
    note: 'Search uses String.includes on the lower-cased description.',
  },
  {
    id: 'srch-single-space-is-not-trimmed',
    purpose: 'a single space is used as-is: only descriptions that contain a space match',
    inputs: [],
    month: 'Mar',
    searchTerm: ' ',
    expectedRows: 11,
    expectedTotal: 1336,
    note: 'Matches Rent payment, Whole Foods x2, Gas station x2, Movie tickets x2, Electric bill x2, Amazon order x2 (no space in Pharmacy, Netflix, category names or dates). Policy on trimming is unconfirmed.',
  },
  {
    id: 'srch-trailing-space-narrows-match',
    purpose: 'a trailing space narrows "rent" to descriptions with a word starting "rent "',
    inputs: [],
    month: 'Mar',
    searchTerm: 'rent ',
    expectedRows: 1,
    expectedTotal: 1200,
    note: 'Only "Rent payment" contains "rent ". Without a trailing space "rent" also matches only that line, so this guards against the app trimming the term (policy unconfirmed).',
  },
];

/* ------------------------------------------------------------------ */
/* 2. Cross-view effects per period (Budgets / Charts)                 */
/* ------------------------------------------------------------------ */

export interface BudgetCardExpectation {
  category: ExpenseCategory;
  /** Text fragments the category card must contain, e.g. "$220.00 of $200.00". */
  contains: string[];
}

export interface ChartsExpectation {
  /** Value of the Total Spent KPI. */
  totalSpent: number;
  /** Value of the Transactions KPI. */
  transactions: number;
  /** Sub-label under Total Spent, e.g. "↑ 14.5% vs last month". */
  totalSpentSub: string;
}

export interface CrossViewPeriodExpectation {
  month: Month;
  budgets?: BudgetCardExpectation[];
  charts?: ChartsExpectation;
}

export interface CrossViewScenario {
  id: string;
  purpose: string;
  inputs: (ExpenseInput & { category: ExpenseCategory; date: string })[];
  /** Check each period in order: select the month on the tab, then compare. */
  periods: CrossViewPeriodExpectation[];
  note?: string;
}

export const CROSS_VIEW_SCENARIOS: CrossViewScenario[] = [
  {
    id: 'xv-feb-over-budget-does-not-touch-mar',
    purpose: 'an over-budget Feb Entertainment posting flags Feb only; Mar keeps its seeded spend',
    inputs: [{ description: 'Feb festival pass', amount: '200.00', category: 'Entertainment', date: '2026-02-12' }],
    periods: [
      {
        month: 'Feb',
        budgets: [{ category: 'Entertainment', contains: ['$220.00 of $200.00', '$20.00 over', '110%'] }],
        charts: { totalSpent: 1582, transactions: 16, totalSpentSub: '↑ 14.5% vs last month' },
      },
      {
        month: 'Mar',
        budgets: [{ category: 'Entertainment', contains: ['$20.00 of $200.00', '$180.00 left', '10%'] }],
        charts: { totalSpent: 1382, transactions: 15, totalSpentSub: '↓ 12.6% vs last month' },
      },
    ],
    note: 'Month switch is global (selectedMonth), so the period is changed from the Budgets/Charts month buttons. Derived from DashboardTab/BudgetsTab formulas: (1382-1582)/1582 = -12.6%; (1582-1382)/1382 = +14.5%. Sub-label text with arrows is unverified in the UI.',
  },
  {
    id: 'xv-out-of-range-line-absent-from-charts-and-budgets',
    purpose: 'an April line is accepted but changes neither Mar Charts totals nor Mar Shopping budget',
    inputs: [{ description: 'Apr gadget', amount: '300.00', category: 'Shopping', date: '2026-04-10' }],
    periods: [
      {
        month: 'Mar',
        budgets: [{ category: 'Shopping', contains: ['$30.00 of $400.00', '$370.00 left', '8%'] }],
        charts: { totalSpent: 1382, transactions: 15, totalSpentSub: '↑ 0.0% vs last month' },
      },
    ],
    note: 'Follows getMonthTransactions ("2026-MM" prefix); policy for out-of-range dates is unconfirmed (see per-after-range in expensesScenarios.ts). 30/400 = 7.5% is rendered by toFixed(0) as "8%". Sub-label: Mar and Feb are both $1,382 so the change is 0.0% and the arrow is "↑" (spentChange >= 0).',
  },
  {
    id: 'xv-jan-has-no-previous-month',
    purpose: 'January (first period) shows a 0.0% change and no Net Savings comparison',
    inputs: [],
    periods: [
      {
        month: 'Jan',
        charts: { totalSpent: 1382, transactions: 15, totalSpentSub: '↑ 0.0% vs last month' },
      },
    ],
    note: 'prevSpent is 0 for Jan so spentChange is 0 and shows "↑ 0.0%"; Net Savings has no sub-label in Jan (sub is undefined when selectedMonth is 0). Characterization of current behaviour, not a confirmed requirement.',
  },
];

/* ------------------------------------------------------------------ */
/* 3. Local filter state when leaving the tab                           */
/* ------------------------------------------------------------------ */

export interface FilterResetScenario {
  id: string;
  purpose: string;
  filterCategory: ExpenseCategory;
  searchTerm: string;
  /** Rows expected while the filter + search are applied. */
  rowsWhileFiltered: number;
  /** After Charts -> Expenses the category/search are expected to be back to defaults. */
  rowsAfterReturn: number;
  totalAfterReturn: number;
  note?: string;
}

export const FILTER_RESET_SCENARIOS: FilterResetScenario[] = [
  {
    id: 'fr-filter-and-search-reset-after-tab-switch',
    purpose: 'category filter and search text are component state: leaving Expenses and returning shows the full ledger',
    filterCategory: 'Food',
    searchTerm: 'whole',
    rowsWhileFiltered: 2,
    rowsAfterReturn: 15,
    totalAfterReturn: 1382,
    note: 'catFilter/search are useState inside ExpensesTab (unmounted on tab change); the period is global and is kept (see expenses.ledger.period.spec.ts). Whether filters SHOULD persist is an unconfirmed product decision.',
  },
];
