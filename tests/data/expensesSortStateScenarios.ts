import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Datasets for Expenses behaviour NOT covered by expensesScenarios.ts or
 * expensesFilterSearchScenarios.ts: column sorting, filter/search state across
 * month switches, the add-form default date, number parsing and literal
 * (non-regex) search. Generated after PR #116.
 *
 * Derived from ExpensesTab / getMonthTransactions / reducer in src/App.jsx
 * (read on `main`; NOT executed):
 *  - default sort is date desc; clicking the active column toggles desc <-> asc,
 *    clicking another column selects it with desc first;
 *  - month view = dates that startWith `2026-MM` (year is hard-coded);
 *  - search/category/sort state lives in ExpensesTab; handleAdd only checks that
 *    description and amount are non-empty (date is NOT validated);
 *  - the form date default is computed once from selectedMonth at mount.
 *
 * Seed (Math.random stubbed to 0, see tests/helpers/expensesSetup.ts), March view:
 * 15 rows dated 2026-03-01 with amounts
 *   Housing 1200 x1 | Food 8 x2 | Transport 5 x2 | Entertainment 10 x2
 *   Health 15 x2    | Utilities 30 x2 | Shopping 15 x2 | Subscriptions 8 x2
 * (total 1382). Ties are NOT asserted in order: only the value/category
 * sequences below are deterministic.
 *
 * Data only: no spec consumes this file yet.
 */

export type SortColumn = 'date' | 'amount' | 'category';

export interface SortScenario {
  id: string;
  purpose: string;
  /** Expenses posted first (default date 2026-03-15 unless `date` is set). */
  post?: ExpenseInput[];
  categoryFilter: 'All' | ExpenseCategory;
  search: string;
  /** Header clicks in order; the app starts at date desc. */
  clicks: SortColumn[];
  /** Expected column values top-to-bottom after the clicks. */
  expectedAmounts?: number[];
  expectedDates?: string[];
  /** Category counts top-to-bottom, as [category, rows] groups. */
  expectedCategoryGroups?: [ExpenseCategory, number][];
  expectedCount: number;
  expectedTotal: number;
  note?: string;
}

const SEED_DATES = Array<string>(15).fill('2026-03-01');

export const SORT_SCENARIOS: SortScenario[] = [
  {
    id: 'sort-amount-desc', purpose: 'first click on Amount sorts largest first',
    categoryFilter: 'All', search: '', clicks: ['amount'],
    expectedAmounts: [1200, 30, 30, 15, 15, 15, 15, 10, 10, 8, 8, 8, 8, 5, 5],
    expectedCount: 15, expectedTotal: 1382,
  },
  {
    id: 'sort-amount-asc', purpose: 'second click on Amount reverses to smallest first',
    categoryFilter: 'All', search: '', clicks: ['amount', 'amount'],
    expectedAmounts: [5, 5, 8, 8, 8, 8, 10, 10, 15, 15, 15, 15, 30, 30, 1200],
    expectedCount: 15, expectedTotal: 1382,
  },
  {
    id: 'sort-amount-third-click', purpose: 'third click on Amount returns to desc (toggle, not 3-state)',
    categoryFilter: 'All', search: '', clicks: ['amount', 'amount', 'amount'],
    expectedAmounts: [1200, 30, 30, 15, 15, 15, 15, 10, 10, 8, 8, 8, 8, 5, 5],
    expectedCount: 15, expectedTotal: 1382,
  },
  {
    id: 'sort-category-desc', purpose: 'first click on Category sorts Z-A (desc first)',
    categoryFilter: 'All', search: '', clicks: ['category'],
    expectedCategoryGroups: [
      ['Utilities', 2], ['Transport', 2], ['Subscriptions', 2], ['Shopping', 2],
      ['Housing', 1], ['Health', 2], ['Food', 2], ['Entertainment', 2],
    ],
    expectedCount: 15, expectedTotal: 1382,
  },
  {
    id: 'sort-category-asc', purpose: 'second click on Category sorts A-Z',
    categoryFilter: 'All', search: '', clicks: ['category', 'category'],
    expectedCategoryGroups: [
      ['Entertainment', 2], ['Food', 2], ['Health', 2], ['Housing', 1],
      ['Shopping', 2], ['Subscriptions', 2], ['Transport', 2], ['Utilities', 2],
    ],
    expectedCount: 15, expectedTotal: 1382,
  },
  {
    id: 'sort-date-default-desc', purpose: 'default order is newest first: late posting on top, early posting just below the seed block',
    post: [
      { description: 'Late item', amount: '10', category: 'Food', date: '2026-03-31' },
      { description: 'Early item', amount: '10', category: 'Food', date: '2026-03-02' },
    ],
    categoryFilter: 'All', search: '', clicks: [],
    expectedDates: ['2026-03-31', '2026-03-02', ...SEED_DATES],
    expectedCount: 17, expectedTotal: 1402,
  },
  {
    id: 'sort-date-asc', purpose: 'clicking the already-active Date column flips to oldest first',
    post: [
      { description: 'Late item', amount: '10', category: 'Food', date: '2026-03-31' },
      { description: 'Early item', amount: '10', category: 'Food', date: '2026-03-02' },
    ],
    categoryFilter: 'All', search: '', clicks: ['date'],
    expectedDates: [...SEED_DATES, '2026-03-02', '2026-03-31'],
    expectedCount: 17, expectedTotal: 1402,
  },
  {
    id: 'sort-with-category-filter', purpose: 'sort applies inside a category filter: posted 40.00 Food row leads on amount desc',
    post: [{ description: 'Team lunch', amount: '40.00', category: 'Food' }],
    categoryFilter: 'Food', search: '', clicks: ['amount'],
    expectedAmounts: [40, 8, 8],
    expectedCount: 3, expectedTotal: 56,
  },
  {
    id: 'sort-with-search', purpose: 'sort applies inside a search result; Housing row (1200) leads',
    categoryFilter: 'All', search: '03-01', clicks: ['amount'],
    expectedAmounts: [1200, 30, 30, 15, 15, 15, 15, 10, 10, 8, 8, 8, 8, 5, 5],
    expectedCount: 15, expectedTotal: 1382,
  },
  {
    id: 'sort-large-amount-on-top', purpose: 'numeric (not string) comparison: 9999999.99 sorts above 1200',
    post: [{ description: 'Large invoice', amount: '9999999.99', category: 'Housing' }],
    categoryFilter: 'All', search: '', clicks: ['amount'],
    expectedAmounts: [9999999.99, 1200, 30, 30, 15, 15, 15, 15, 10, 10, 8, 8, 8, 8, 5, 5],
    expectedCount: 16, expectedTotal: 10001381.99,
    note: 'Footer renders as $10,001,381.99.',
  },
];

/**
 * Filter/search state across month switches. State lives in ExpensesTab and the
 * month buttons dispatch SET_MONTH. Whether the tab remounts (resetting the
 * inputs) was NOT verified (MonthButton not read): these are characterizations
 * of what the code suggests, to be confirmed on first run.
 */
export const MONTH_SWITCH_SCENARIOS = [
  {
    id: 'month-keeps-filter-and-search',
    startMonth: 'Mar', categoryFilter: 'Food', search: 'whole foods',
    before: { count: 2, total: 16 },
    switchTo: 'Feb', after: { count: 2, total: 16 },
    note: 'Assumes inputs persist; Feb seed is the same two Food rows dated 2026-02-01.',
  },
  {
    id: 'month-date-search-goes-empty',
    startMonth: 'Mar', categoryFilter: 'All', search: '2026-03',
    before: { count: 15, total: 1382 },
    switchTo: 'Feb', after: { count: 0, total: 0 },
    note: 'Assumes the search persists; a month-bound date query must then empty the Feb view, and the empty state text is "No transactions found".',
  },
] as const;

/**
 * Add-form default date is computed once at mount from selectedMonth (March ->
 * 2026-03-15). If the tab is not remounted on month change, the form keeps
 * 2026-03-15 while the Feb view is open and the new row is not visible there.
 */
export const FORM_DEFAULT_DATE_SCENARIO = {
  id: 'form-date-stale-after-month-switch',
  openOn: 'Mar', switchTo: 'Feb',
  input: { description: 'Stale date probe', amount: '12', category: 'Food' } as ExpenseInput,
  expectedFormDateAtOpen: '2026-03-15',
  visibleInFebAfterSave: { count: 15, total: 1382 },
  visibleInMarAfterSave: { count: 16, total: 1394 },
  note: 'Suspected usability gap (unverified): user in Feb view posts a March-dated row that disappears from view. Desired policy unconfirmed.',
} as const;

/** Add-form date is not validated; an empty date is accepted but matches no month. */
export const EMPTY_DATE_SCENARIO = {
  id: 'date-empty-accepted-but-hidden',
  input: { description: 'No date probe', amount: '15', category: 'Food', date: '' } as ExpenseInput,
  expectedVisibleInAnyMonth: false,
  expectedMarch: { count: 15, total: 1382 },
  note: 'Characterization: handleAdd only checks description/amount. Whether the date input can be cleared via the test driver is unverified.',
} as const;

/** Number-input parsing (parseFloat on a type=number field). */
export const AMOUNT_PARSING_SCENARIOS = [
  { id: 'parse-leading-dot', purpose: '".5" is parsed as 0.50', input: { description: 'Leading dot', amount: '.5', category: 'Food' } as ExpenseInput, expectedAmountText: '$0.50', expectedTotalAfter: 1382.5 },
  { id: 'parse-exponent', purpose: '"1e2" is accepted by number inputs and parsed as 100', input: { description: 'Exponent', amount: '1e2', category: 'Food' } as ExpenseInput, expectedAmountText: '$100.00', expectedTotalAfter: 1482, note: 'Unverified policy: exponent notation is probably unintended input.' },
  { id: 'parse-trailing-zeros', purpose: '"12.50" shows two decimals', input: { description: 'Trailing zero', amount: '12.50', category: 'Food' } as ExpenseInput, expectedAmountText: '$12.50', expectedTotalAfter: 1394.5 },
] as const;

/** Search is a literal substring match (String.includes), never a regex. */
export const LITERAL_SEARCH_SCENARIOS = [
  { id: 'lit-dot-seed', purpose: '"." matches nothing in the seed', search: '.', expectedCount: 0, expectedTotal: 0 },
  { id: 'lit-star-seed', purpose: '"*" is not a wildcard', search: '*', expectedCount: 0, expectedTotal: 0 },
  { id: 'lit-paren-seed', purpose: 'unbalanced "(" does not throw and matches nothing', search: '(', expectedCount: 0, expectedTotal: 0 },
  { id: 'lit-dot-posted', purpose: '"." finds only the posted row containing a literal dot', post: { description: 'Mr. Smith (consulting)', amount: '20', category: 'Food' } as ExpenseInput, search: '.', expectedCount: 1, expectedTotal: 20 },
  { id: 'lit-paren-posted', purpose: '"(" finds the posted row', post: { description: 'Mr. Smith (consulting)', amount: '20', category: 'Food' } as ExpenseInput, search: '(', expectedCount: 1, expectedTotal: 20 },
  { id: 'lit-star-posted', purpose: '"*" still matches nothing after posting that row', post: { description: 'Mr. Smith (consulting)', amount: '20', category: 'Food' } as ExpenseInput, search: '*', expectedCount: 0, expectedTotal: 0 },
] as const;

/**
 * Month filter hard-codes the year: resolves the "unverified" note on
 * `per-prior-year-same-month` in expensesScenarios.ts. `getMonthTransactions`
 * uses startsWith(`2026-MM`), so another year's March is in no period.
 */
export const YEAR_BOUNDARY_SCENARIO = {
  id: 'year-hardcoded-2026',
  input: { description: 'Mar 2025', amount: '10', date: '2025-03-15' } as ExpenseInput,
  expectedMarch: { count: 15, total: 1382 },
  note: 'Derived from getMonthTransactions in src/App.jsx; not executed.',
} as const;
