import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Expenses datasets not covered by expensesScenarios.ts or expensesFilterSearchExtra.ts:
 * column sorting, search matching on date/category/description, empty-state text,
 * and month switching. Data only: no spec consumes this file. NOT executed.
 *
 * Expected values are derived from reading ExpensesTab / reducer in src/App.jsx (main) and
 * SEED in tests/helpers/expensesSetup.ts (Math.random stubbed to 0, so every month holds
 * 15 lines dated the 1st, total $1,382.00). With the stub the seeded descriptions are the
 * first entry of each category list:
 *   Housing "Rent payment" | Food "Whole Foods" | Transport "Gas station" |
 *   Entertainment "Movie tickets" | Health "Pharmacy" | Utilities "Electric bill" |
 *   Shopping "Amazon order" | Subscriptions "Netflix".
 * Viewed month is Mar unless `viewMonth` says otherwise.
 */

export type Month = 'Jan' | 'Feb' | 'Mar';
export type SortColumn = 'Date' | 'Category' | 'Amount';

type PostedLine = ExpenseInput & { category: ExpenseCategory };

/** Sorting: clicking a new column sorts desc; clicking it again toggles asc (toggleSort). */
export interface SortScenario {
  id: string;
  purpose: string;
  inputs: PostedLine[];
  filterCategory?: ExpenseCategory;
  /** Column header clicks, in order. */
  clicks: SortColumn[];
  /** Descriptions expected at the top of the table, in order. */
  expectedFirstDescriptions?: string[];
  /** Descriptions expected at the bottom of the table, in order (used where seeded rows tie). */
  expectedLastDescriptions?: string[];
  expectedRows: number;
  note?: string;
}

export const SORT_SCENARIOS: SortScenario[] = [
  {
    id: 'sort-amount-desc-new-large-first',
    purpose: 'first click on Amount sorts descending: a posted 5,000.00 line precedes the seeded 1,200.00 rent',
    inputs: [{ description: 'Sort big', amount: '5000.00', category: 'Shopping' }],
    clicks: ['Amount'],
    expectedFirstDescriptions: ['Sort big', 'Rent payment'],
    expectedRows: 16,
  },
  {
    id: 'sort-amount-asc-new-tiny-first',
    purpose: 'second click on Amount toggles to ascending: a posted 0.01 line precedes the seeded 5.00 lines',
    inputs: [{ description: 'Sort tiny', amount: '0.01', category: 'Food' }],
    clicks: ['Amount', 'Amount'],
    expectedFirstDescriptions: ['Sort tiny', 'Gas station'],
    expectedRows: 16,
    note: 'Second row assumes the two seeded 5.00 Transport lines are both "Gas station" (Math.random stub).',
  },
  {
    id: 'sort-date-default-desc',
    purpose: 'default order is date descending: the latest posted day is first, the 2nd of the month precedes the seeded 1st',
    inputs: [
      { description: 'Sort Mar 31', amount: '10.00', category: 'Food', date: '2026-03-31' },
      { description: 'Sort Mar 02', amount: '10.00', category: 'Food', date: '2026-03-02' },
    ],
    clicks: [],
    expectedFirstDescriptions: ['Sort Mar 31', 'Sort Mar 02'],
    expectedRows: 17,
  },
  {
    id: 'sort-date-asc-latest-last',
    purpose: 'clicking Date toggles to ascending: posted late-month lines end up last, in order',
    inputs: [
      { description: 'Sort Mar 31', amount: '10.00', category: 'Food', date: '2026-03-31' },
      { description: 'Sort Mar 02', amount: '10.00', category: 'Food', date: '2026-03-02' },
    ],
    clicks: ['Date'],
    expectedLastDescriptions: ['Sort Mar 02', 'Sort Mar 31'],
    expectedRows: 17,
    note: 'Seeded rows all share 03-01, so only the tail is asserted (tie order not specified).',
  },
  {
    id: 'sort-category-desc-then-asc',
    purpose: 'category sort is alphabetical: desc starts with Utilities, asc with Entertainment',
    inputs: [],
    clicks: ['Category'],
    expectedFirstDescriptions: ['Electric bill', 'Electric bill'],
    expectedRows: 15,
    note: 'After a second Category click expect asc: first two rows are Entertainment ("Movie tickets" x2).',
  },
  {
    id: 'sort-with-active-filter',
    purpose: 'sorting by amount ascending keeps the Food filter: posted 0.50 line first, other categories stay hidden',
    inputs: [{ description: 'Food tiny', amount: '0.50', category: 'Food' }],
    filterCategory: 'Food',
    clicks: ['Amount', 'Amount'],
    expectedFirstDescriptions: ['Food tiny'],
    expectedRows: 3,
    note: 'Filtered total should be 16.50 (SEED Food 16 + 0.50).',
  },
];

/** Search matches description, category name and date text (substring, case-insensitive). */
export interface SearchFieldScenario {
  id: string;
  purpose: string;
  searchTerm: string;
  expectedRows: number;
  expectedTotal: number;
  /** Footer count label: "1 transaction" (singular) vs "N transactions". */
  expectedCountLabel: string;
  expectEmptyState?: boolean;
  note?: string;
}

export const SEARCH_FIELD_SCENARIOS: SearchFieldScenario[] = [
  { id: 'search-by-date-text', purpose: 'search matches the date column: every seeded March line is dated 2026-03-01', searchTerm: '03-01', expectedRows: 15, expectedTotal: 1382, expectedCountLabel: '15 transactions' },
  { id: 'search-by-category-name', purpose: 'search matches the category field even when no description contains the term', searchTerm: 'subscr', expectedRows: 2, expectedTotal: 16, expectedCountLabel: '2 transactions' },
  { id: 'search-by-description-substring', purpose: 'partial description match across rows', searchTerm: 'bill', expectedRows: 2, expectedTotal: 60, expectedCountLabel: '2 transactions', note: 'Two seeded "Electric bill" lines; relies on the Math.random stub.' },
  { id: 'search-single-result-singular-label', purpose: 'one match shows the singular footer label', searchTerm: 'Rent payment', expectedRows: 1, expectedTotal: 1200, expectedCountLabel: '1 transaction' },
  { id: 'search-no-match-empty-state', purpose: 'no match shows "No transactions found", 0 transactions and Total $0.00', searchTerm: 'zzzz-no-match', expectedRows: 0, expectedTotal: 0, expectedCountLabel: '0 transactions', expectEmptyState: true },
  { id: 'search-other-month-date-in-march', purpose: 'a February date as search term finds nothing in the March view (month filter applies first)', searchTerm: '2026-02', expectedRows: 0, expectedTotal: 0, expectedCountLabel: '0 transactions', expectEmptyState: true },
];

/** Month switching and the date the form proposes. */
export interface MonthSwitchScenario {
  id: string;
  purpose: string;
  inputs: PostedLine[];
  /** Month shown while the line is posted. */
  postedWhileViewing: Month;
  /** Rows and total expected in each month after posting. */
  expected: Partial<Record<Month, { rows: number; total: number }>>;
  note?: string;
}

export const MONTH_SWITCH_SCENARIOS: MonthSwitchScenario[] = [
  {
    id: 'month-line-only-in-own-month',
    purpose: 'a February-dated line changes only the February view',
    inputs: [{ description: 'Feb only', amount: '77.00', category: 'Shopping', date: '2026-02-10' }],
    postedWhileViewing: 'Mar',
    expected: { Mar: { rows: 15, total: 1382 }, Feb: { rows: 16, total: 1459 }, Jan: { rows: 15, total: 1382 } },
    note: 'Jan/Feb seeded totals equal Mar only under the Math.random stub.',
  },
  {
    id: 'month-form-default-date-stale',
    purpose: 'characterization: the form date is initialised once (Mar 15) so a line posted after switching to Jan with the default date lands in March',
    inputs: [{ description: 'Default date probe', amount: '12.00', category: 'Food' }],
    postedWhileViewing: 'Jan',
    expected: { Jan: { rows: 15, total: 1382 }, Mar: { rows: 16, total: 1394 } },
    note: 'Derived from useState initialiser in ExpensesTab (date uses selectedMonth at mount); likely unintended, confirm desired policy. Open Expenses in the default month, then switch to Jan before adding.',
  },
  {
    id: 'month-cleared-date-hidden',
    purpose: 'characterization: clearing the date field still posts the line (date ""), visible in no month',
    inputs: [{ description: 'No date probe', amount: '8.00', category: 'Food', date: '' }],
    postedWhileViewing: 'Mar',
    expected: { Jan: { rows: 15, total: 1382 }, Feb: { rows: 15, total: 1382 }, Mar: { rows: 15, total: 1382 } },
    note: 'handleAdd only checks description and amount; getMonthTransactions filters by date prefix.',
  },
];
