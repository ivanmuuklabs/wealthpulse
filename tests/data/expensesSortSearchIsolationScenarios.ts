import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';
import type { ViewMonth } from './expensesFilterPeriodPostingScenarios';

/**
 * Datasets for Expenses behaviour NOT yet covered by the other data files:
 *   1. column sorting over seeded + posted lines,
 *   2. search matching description / category / date fragment,
 *   3. month isolation WITHOUT a category filter (row count + footer total).
 *
 * Baseline (tests/helpers/expensesSetup.ts, Math.random stubbed to 0): every month
 * holds 15 lines totalling $1,382.00, all dated the 1st of the month. Seeded amounts
 * range from 5 (Transport) to 1,200 (Housing). Default form date in Mar is 2026-03-15.
 *
 * Basis: ExpensesTab / getMonthTransactions in src/App.jsx (main), read while writing:
 *  - default sort is date DESC; clicking the active column toggles direction, clicking
 *    another column selects it DESC (toggleSort);
 *  - category sort uses localeCompare on the category name;
 *  - search is case-insensitive over description OR category OR date (substring);
 *  - the month filter is `date.startsWith('2026-MM')`, so other years never match.
 * Expected values are derived from the seed + posted amounts; NOT executed.
 */

export interface SortScenario {
  id: string;
  purpose: string;
  /** Lines posted first (explicit dates). */
  inputs: (ExpenseInput & { category: ExpenseCategory; date: string })[];
  viewMonth: ViewMonth;
  sortColumn: 'Date' | 'Category' | 'Amount';
  /** Header clicks after the default state (date DESC). */
  clicks: number;
  expectedFirst: { date?: string; category?: ExpenseCategory; amount?: number };
  expectedLast: { date?: string; category?: ExpenseCategory; amount?: number };
  expectedRows: number;
  note?: string;
}

export const SORT_SCENARIOS: SortScenario[] = [
  { id: 'sort-date-default-desc', purpose: 'default order is date DESC: posted month-end line first, seed (1st) last', inputs: [
    { description: 'Month end probe', amount: '10.00', category: 'Food', date: '2026-03-31' },
    { description: 'Early probe', amount: '10.00', category: 'Food', date: '2026-03-02' },
  ], viewMonth: 'Mar', sortColumn: 'Date', clicks: 0, expectedFirst: { date: '2026-03-31' }, expectedLast: { date: '2026-03-01' }, expectedRows: 17 },
  { id: 'sort-date-asc', purpose: 'one click on Date flips to ASC: seed (1st) first, posted month-end line last', inputs: [
    { description: 'Month end probe', amount: '10.00', category: 'Food', date: '2026-03-31' },
    { description: 'Early probe', amount: '10.00', category: 'Food', date: '2026-03-02' },
  ], viewMonth: 'Mar', sortColumn: 'Date', clicks: 1, expectedFirst: { date: '2026-03-01' }, expectedLast: { date: '2026-03-31' }, expectedRows: 17 },
  { id: 'sort-amount-desc', purpose: 'first click on Amount = DESC: posted 2,500.00 above the 1,200.00 rent, smallest seed (5) last', inputs: [
    { description: 'Sort high probe', amount: '2500.00', category: 'Housing', date: '2026-03-15' },
  ], viewMonth: 'Mar', sortColumn: 'Amount', clicks: 1, expectedFirst: { amount: 2500 }, expectedLast: { amount: 5 }, expectedRows: 16 },
  { id: 'sort-amount-asc', purpose: 'second click on Amount = ASC: smallest seed (5) first, posted 2,500.00 last', inputs: [
    { description: 'Sort high probe', amount: '2500.00', category: 'Housing', date: '2026-03-15' },
  ], viewMonth: 'Mar', sortColumn: 'Amount', clicks: 2, expectedFirst: { amount: 5 }, expectedLast: { amount: 2500 }, expectedRows: 16 },
  { id: 'sort-category-desc', purpose: 'first click on Category = DESC by name: Utilities first, Entertainment last (seed only)', inputs: [],
    viewMonth: 'Mar', sortColumn: 'Category', clicks: 1, expectedFirst: { category: 'Utilities' }, expectedLast: { category: 'Entertainment' }, expectedRows: 15 },
  { id: 'sort-category-asc', purpose: 'second click on Category = ASC by name: Entertainment first, Utilities last (seed only)', inputs: [],
    viewMonth: 'Mar', sortColumn: 'Category', clicks: 2, expectedFirst: { category: 'Entertainment' }, expectedLast: { category: 'Utilities' }, expectedRows: 15 },
];

export interface SearchFieldScenario {
  id: string;
  purpose: string;
  inputs: (ExpenseInput & { category: ExpenseCategory; date: string })[];
  viewMonth: ViewMonth;
  searchTerm: string;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

/** Search over the three searchable fields, no category filter (Mar unless noted). */
export const SEARCH_FIELD_SCENARIOS: SearchFieldScenario[] = [
  { id: 'srch-category-name', purpose: 'term equal to a category name matches that category\'s seed rows only', inputs: [],
    viewMonth: 'Mar', searchTerm: 'health', expectedRows: 2, expectedTotal: 30, note: 'At Math.random=0 each category uses its first description (App.jsx descs); none of them contains "health", so only the 2 Health rows match.' },
  { id: 'srch-description-in-other-category', purpose: 'posted Food line whose description is "Health" is matched alongside the 2 Health seed rows', inputs: [
    { description: 'Health', amount: '11.00', category: 'Food', date: '2026-03-15' },
  ], viewMonth: 'Mar', searchTerm: 'health', expectedRows: 3, expectedTotal: 41 },
  { id: 'srch-date-fragment-unique', purpose: 'date fragment 03-15 matches only the posted line (seed rows are all dated the 1st)', inputs: [
    { description: 'Mid month probe', amount: '33.00', category: 'Shopping', date: '2026-03-15' },
  ], viewMonth: 'Mar', searchTerm: '03-15', expectedRows: 1, expectedTotal: 33 },
  { id: 'srch-date-fragment-first-day', purpose: 'date fragment 03-01 matches all 15 seed rows (all dated the 1st)', inputs: [],
    viewMonth: 'Mar', searchTerm: '03-01', expectedRows: 15, expectedTotal: 1382 },
  { id: 'srch-no-match', purpose: 'unmatched term: empty state, 0 rows, $0.00 total', inputs: [],
    viewMonth: 'Mar', searchTerm: 'zzz-no-such-line', expectedRows: 0, expectedTotal: 0, note: 'Total text for an empty result ($0.00) follows the footer reduce in App.jsx.' },
];

export interface MonthIsolationScenario {
  id: string;
  purpose: string;
  inputs: (ExpenseInput & { category: ExpenseCategory; date: string })[];
  /** Ledger (no category filter, no search) per month after posting. */
  expectedByMonth: Record<ViewMonth, { rows: number; total: number }>;
  note?: string;
}

const BASE = { rows: 15, total: 1382 };

/** Month isolation without a category filter: row count + footer total per month. */
export const MONTH_ISOLATION_SCENARIOS: MonthIsolationScenario[] = [
  { id: 'iso-feb-line-only-in-feb', purpose: 'Feb-dated line moves only Feb', inputs: [
    { description: 'Feb isolation', amount: '40.00', category: 'Food', date: '2026-02-10' },
  ], expectedByMonth: { Jan: BASE, Feb: { rows: 16, total: 1422 }, Mar: BASE } },
  { id: 'iso-mar-last-day-only-in-mar', purpose: 'Mar 31 line moves only Mar (upper cut-off)', inputs: [
    { description: 'Mar last day', amount: '25.00', category: 'Shopping', date: '2026-03-31' },
  ], expectedByMonth: { Jan: BASE, Feb: BASE, Mar: { rows: 16, total: 1407 } } },
  { id: 'iso-prior-year-same-month', purpose: 'Mar 2025 line is not shown in Mar 2026', inputs: [
    { description: 'Mar 2025 probe', amount: '10.00', category: 'Food', date: '2025-03-15' },
  ], expectedByMonth: { Jan: BASE, Feb: BASE, Mar: BASE }, note: 'Resolves the "unverified" note on per-prior-year-same-month: getMonthTransactions uses startsWith("2026-MM"). Characterization; desired policy unconfirmed.' },
  { id: 'iso-after-range-april', purpose: 'Apr 2026 line is in no selectable month', inputs: [
    { description: 'Apr probe', amount: '10.00', category: 'Food', date: '2026-04-01' },
  ], expectedByMonth: { Jan: BASE, Feb: BASE, Mar: BASE }, note: 'Characterization; matches PERIOD_SCENARIOS per-after-range.' },
  { id: 'iso-one-line-per-month', purpose: 'one line per month: each month moves by its own amount only (cent-level sums)', inputs: [
    { description: 'Jan probe', amount: '0.10', category: 'Food', date: '2026-01-31' },
    { description: 'Feb probe', amount: '0.20', category: 'Food', date: '2026-02-28' },
    { description: 'Mar probe', amount: '0.30', category: 'Food', date: '2026-03-01' },
  ], expectedByMonth: { Jan: { rows: 16, total: 1382.1 }, Feb: { rows: 16, total: 1382.2 }, Mar: { rows: 16, total: 1382.3 } } },
];
