import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Additional Expenses datasets generated after PR #112. Data only: no spec
 * consumes this file yet. Complements expensesScenarios.ts,
 * expensesFilterScenarios.ts and expensesPeriodFilterScenarios.ts, which do not
 * cover column sorting or the add-form default date.
 *
 * Basis: ExpensesTab in src/App.jsx (read on main) and the seed documented in
 * tests/helpers/expensesSetup.ts (Math.random stubbed to 0: 15 lines per month,
 * all dated the 1st). Not executed or type-checked.
 *
 * App behaviour used here (from the source):
 *  - Initial sort is date desc. Clicking a NEW column sorts it desc; clicking
 *    the active column toggles desc <-> asc (toggleSort).
 *  - Category sort uses localeCompare on the category name.
 *  - Sort state, search and category filter are local to ExpensesTab, so they
 *    survive a period (month) change but reset when the tab is re-opened.
 *  - The form date is initialised once from the month selected when the tab
 *    mounts (day 15) and is NOT updated when the month buttons are used.
 */

export type SortField = 'date' | 'amount' | 'category';
export type SortDir = 'desc' | 'asc';

export interface SortScenario {
  id: string;
  purpose: string;
  /** Header clicks, in order, starting from the initial state (date desc). */
  clicks: SortField[];
  expectedField: SortField;
  expectedDir: SortDir;
  /** Lines added through the form before sorting (Mar view). */
  added?: ExpenseInput[];
  /**
   * Visible-row order is asserted only where the seed has no ties: the first
   * (and, when given, last) row. Seeded amounts and dates tie heavily, so do
   * NOT assert the full order of tied rows.
   */
  expectedFirst: { description?: string; category?: ExpenseCategory; date?: string; amount?: number };
  expectedLast?: { description?: string; category?: ExpenseCategory; date?: string; amount?: number };
  note?: string;
}

/** Distinct, non-tying lines so date/amount order is deterministic. */
const EXTREMES: ExpenseInput[] = [
  { description: 'Sort high', amount: '5000.00', category: 'Shopping', date: '2026-03-31' },
  { description: 'Sort low', amount: '0.01', category: 'Food', date: '2026-03-02' },
];

export const SORT_SCENARIOS: SortScenario[] = [
  {
    id: 'sort-default-date-desc',
    purpose: 'initial order is newest first: the 03-31 line precedes the 03-02 line, seeded 03-01 lines follow',
    clicks: [], expectedField: 'date', expectedDir: 'desc', added: EXTREMES,
    expectedFirst: { description: 'Sort high', date: '2026-03-31' },
  },
  {
    id: 'sort-date-toggle-asc',
    purpose: 'clicking Date once toggles to ascending: seeded 03-01 lines first, 03-31 line last',
    clicks: ['date'], expectedField: 'date', expectedDir: 'asc', added: EXTREMES,
    expectedFirst: { date: '2026-03-01' },
    expectedLast: { description: 'Sort high', date: '2026-03-31' },
  },
  {
    id: 'sort-amount-desc',
    purpose: 'first click on Amount sorts largest first',
    clicks: ['amount'], expectedField: 'amount', expectedDir: 'desc', added: EXTREMES,
    expectedFirst: { description: 'Sort high', amount: 5000 },
    expectedLast: { description: 'Sort low', amount: 0.01 },
  },
  {
    id: 'sort-amount-asc',
    purpose: 'second click on Amount sorts smallest first',
    clicks: ['amount', 'amount'], expectedField: 'amount', expectedDir: 'asc', added: EXTREMES,
    expectedFirst: { description: 'Sort low', amount: 0.01 },
    expectedLast: { description: 'Sort high', amount: 5000 },
  },
  {
    id: 'sort-amount-seeded-largest',
    purpose: 'on the untouched seed the largest line is the Housing rent (1,200.00)',
    clicks: ['amount'], expectedField: 'amount', expectedDir: 'desc',
    expectedFirst: { category: 'Housing', amount: BASELINE.seededByCategory.Housing },
  },
  {
    id: 'sort-category-desc',
    purpose: 'first click on Category sorts Z-A: Utilities first, Entertainment last',
    clicks: ['category'], expectedField: 'category', expectedDir: 'desc',
    expectedFirst: { category: 'Utilities' },
    expectedLast: { category: 'Entertainment' },
    note: 'Seeded categories present: Entertainment, Food, Health, Housing, Shopping, Subscriptions, Transport, Utilities.',
  },
  {
    id: 'sort-category-asc',
    purpose: 'second click on Category sorts A-Z: Entertainment first, Utilities last',
    clicks: ['category', 'category'], expectedField: 'category', expectedDir: 'asc',
    expectedFirst: { category: 'Entertainment' },
    expectedLast: { category: 'Utilities' },
  },
  {
    id: 'sort-switch-column-resets-desc',
    purpose: 'after Amount asc, clicking Category starts at desc again (not asc)',
    clicks: ['amount', 'amount', 'category'], expectedField: 'category', expectedDir: 'desc',
    expectedFirst: { category: 'Utilities' },
  },
];

export interface SortWithSliceScenario {
  id: string;
  purpose: string;
  month: 'Jan' | 'Feb' | 'Mar';
  category: ExpenseCategory | 'All';
  search: string;
  clicks: SortField[];
  expectedDir: SortDir;
  added?: ExpenseInput[];
  expectedRows: number;
  expectedTotal: number;
  expectedFirstAmount: number;
  note?: string;
}

/** Sorting must not change the slice: same rows and total, only the order differs. */
export const SORT_WITH_SLICE_SCENARIOS: SortWithSliceScenario[] = [
  {
    id: 'sws-food-amount-desc-with-added',
    purpose: 'Food slice sorted by amount desc: new 99.99 line leads, footer total = seeded 16 + 99.99',
    month: 'Mar', category: 'Food', search: '', clicks: ['amount'], expectedDir: 'desc',
    added: [{ description: 'Big dinner', amount: '99.99', category: 'Food', date: '2026-03-20' }],
    expectedRows: 3, expectedTotal: BASELINE.seededByCategory.Food + 99.99, expectedFirstAmount: 99.99,
    note: 'Compare the footer through currency formatting ($115.99), not raw floats.',
  },
  {
    id: 'sws-persist-across-period',
    purpose: 'Amount sort + Housing filter persist after switching Mar -> Feb (state is local to the tab)',
    month: 'Feb', category: 'Housing', search: '', clicks: ['amount'], expectedDir: 'desc',
    expectedRows: BASELINE.count === 15 ? 1 : 1, expectedTotal: BASELINE.seededByCategory.Housing, expectedFirstAmount: 1200,
    note: 'Set the filter and sort in Mar, then click Feb; the Feb ledger holds the same seed.',
  },
  {
    id: 'sws-all-search-sorted',
    purpose: 'All + "netflix" sorted by Category asc keeps 2 rows / $16.00',
    month: 'Mar', category: 'All', search: 'netflix', clicks: ['category', 'category'], expectedDir: 'asc',
    expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Subscriptions, expectedFirstAmount: 8,
  },
];

export interface FormDateScenario {
  id: string;
  purpose: string;
  /** Month selected when the Expenses tab is opened. */
  openedInMonth: 'Jan' | 'Feb' | 'Mar';
  /** Month button clicked after opening, before opening the form (optional). */
  switchToMonth?: 'Jan' | 'Feb' | 'Mar';
  /** Expected pre-filled value of the date input when the form opens. */
  expectedFormDate: string;
  /** Month in which a line saved with the untouched default date is visible. */
  visibleIn: 'Jan' | 'Feb' | 'Mar';
  note?: string;
}

/**
 * Add-form default date. Derived from `useState(2026-<month>-15)` in
 * ExpensesTab, which is evaluated once at mount.
 */
export const FORM_DEFAULT_DATE_SCENARIOS: FormDateScenario[] = [
  { id: 'fd-open-mar', purpose: 'default tab month (Mar) pre-fills 2026-03-15', openedInMonth: 'Mar', expectedFormDate: '2026-03-15', visibleIn: 'Mar' },
  {
    id: 'fd-switch-to-jan-after-open',
    purpose: 'characterization: switching to Jan after the tab opened keeps the stale Mar default, so a line saved with the default is NOT in the Jan view',
    openedInMonth: 'Mar', switchToMonth: 'Jan', expectedFormDate: '2026-03-15', visibleIn: 'Mar',
    note: 'Likely UX defect (desired policy: default follows the visible month; assumed, unconfirmed). Derived from source, not executed.',
  },
  {
    id: 'fd-reopen-in-jan',
    purpose: 'selecting Jan, leaving Expenses and returning remounts the tab and pre-fills 2026-01-15',
    openedInMonth: 'Jan', expectedFormDate: '2026-01-15', visibleIn: 'Jan',
    note: 'Requires selecting Jan (e.g. on Charts, whose month buttons share selectedMonth) before opening Expenses.',
  },
];
