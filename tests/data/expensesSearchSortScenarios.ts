import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Additional Expenses datasets generated after PR #102. Data only: no spec
 * consumes this file yet. Complements expensesScenarios.ts and
 * expensesFilterScenarios.ts (does not repeat their ids/inputs).
 *
 * Seeded figures assume tests/helpers/expensesSetup.ts (Math.random stubbed to 0):
 * 15 lines / $1,382.00 for the visible month, all seeded lines dated the 1st.
 * Not executed. Entries with `unverified` rely on behaviour not confirmed by an
 * existing spec; confirm before turning them into assertions.
 */

export interface SearchEdgeScenario {
  id: string;
  purpose: string;
  search: string;
  expectedRows: number;
  expectedTotal: number;
  /** True when the expected outcome is inferred, not asserted by an existing spec. */
  unverified?: boolean;
  note?: string;
}

/** Search-box edge cases on the seeded ledger (category filter = All). */
export const SEARCH_EDGE_SCENARIOS: SearchEdgeScenario[] = [
  { id: 'se-upper-case', purpose: 'search is case-insensitive: RENT finds the rent line', search: 'RENT', expectedRows: 1, expectedTotal: BASELINE.seededByCategory.Housing },
  { id: 'se-mixed-case-category', purpose: 'mixed-case category text matches the category subtotal', search: 'uTiLiTiEs', expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Utilities, unverified: true, note: 'Assumes search also lower-cases category text (existing spec asserts "health").' },
  { id: 'se-regex-dot-star', purpose: 'regex metacharacters are treated as literal text', search: '.*', expectedRows: 0, expectedTotal: 0, unverified: true, note: 'Assumes substring matching, not RegExp.' },
  { id: 'se-open-paren', purpose: 'unbalanced parenthesis must not break the page', search: '(', expectedRows: 0, expectedTotal: 0, unverified: true, note: 'Would throw if the app built a RegExp from the input.' },
  { id: 'se-html-tag', purpose: 'markup in search is inert', search: '<script>', expectedRows: 0, expectedTotal: 0, unverified: true },
  { id: 'se-whitespace-only', purpose: 'whitespace-only search', search: '   ', expectedRows: 0, expectedTotal: 0, unverified: true, note: 'Undocumented: may show all rows (if trimmed) or none (if literal). Characterization only.' },
  { id: 'se-date-prefix', purpose: 'search by ISO date prefix (all seeded lines are dated the 1st)', search: '2026-03-01', expectedRows: BASELINE.count, expectedTotal: BASELINE.total, unverified: true, note: 'Relies on search matching the date field.' },
  { id: 'se-unicode-no-hit', purpose: 'non-ASCII search with no hit shows empty state', search: '東京', expectedRows: 0, expectedTotal: 0 },
];

export interface SortFilterScenario {
  id: string;
  purpose: string;
  category: ExpenseCategory;
  sortColumn: 'Amount' | 'Category' | 'Date';
  /** Number of header clicks (1 = first sort, 2 = reversed). */
  clicks: 1 | 2;
  expectedRows: number;
  expectedTotal: number;
  /** First visible amount cell, absolute value. */
  expectedFirstAmount: number;
  unverified?: boolean;
  note?: string;
}

/** Sorting must reorder, never change, the rows a category filter shows. */
export const SORT_FILTER_SCENARIOS: SortFilterScenario[] = [
  { id: 'sf-utilities-amount-desc', purpose: 'filter then sort Amount: row set and total unchanged', category: 'Utilities', sortColumn: 'Amount', clicks: 1, expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Utilities, expectedFirstAmount: 30 },
  { id: 'sf-food-amount-asc', purpose: 'reversed sort under filter keeps both Food lines', category: 'Food', sortColumn: 'Amount', clicks: 2, expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Food, expectedFirstAmount: 8, unverified: true, note: 'Seeded Food lines are both 8; order between ties is undefined, assert only the set.' },
  { id: 'sf-housing-single-row', purpose: 'single-row category sorted both ways stays one row', category: 'Housing', sortColumn: 'Category', clicks: 2, expectedRows: 1, expectedTotal: BASELINE.seededByCategory.Housing, expectedFirstAmount: 1200 },
];

export interface TieBreakScenario {
  id: string;
  purpose: string;
  inputs: ExpenseInput[];
  expectedCount: number;
  expectedTotal: number;
  note?: string;
}

/** Equal amounts / equal dates: ordering is undefined, totals and counts must still be exact. */
export const SORT_TIE_SCENARIOS: TieBreakScenario[] = [
  {
    id: 'tie-equal-amounts-new-category',
    purpose: 'three lines with identical amounts: sort must keep all three, total exact',
    inputs: [
      { description: 'Tie A', amount: '40.00', category: 'Shopping' },
      { description: 'Tie B', amount: '40.00', category: 'Shopping' },
      { description: 'Tie C', amount: '40.00', category: 'Shopping' },
    ],
    expectedCount: BASELINE.count + 3,
    expectedTotal: BASELINE.total + 120,
    note: 'Assert the set of descriptions, not their order.',
  },
  {
    id: 'tie-same-date-different-amounts',
    purpose: 'same-day lines with different amounts: Amount sort orders them, Date sort must not drop any',
    inputs: [
      { description: 'Same day small', amount: '1.00', date: '2026-03-20' },
      { description: 'Same day large', amount: '500.00', date: '2026-03-20' },
    ],
    expectedCount: BASELINE.count + 2,
    expectedTotal: BASELINE.total + 501,
  },
];

export interface MultiCategoryPosting {
  id: string;
  purpose: string;
  inputs: ExpenseInput[];
  expectedCount: number;
  expectedTotal: number;
  /** Expected per-category row count after posting, under the matching filter. */
  expectedByCategory: Partial<Record<ExpenseCategory, { rows: number; total: number }>>;
}

/** Postings across several categories: global total and each category filter must stay consistent. */
export const MULTI_CATEGORY_POSTINGS: MultiCategoryPosting[] = [
  {
    id: 'mc-three-categories',
    purpose: 'one new line each in Food, Transport and Health',
    inputs: [
      { description: 'MC Food', amount: '12.50', category: 'Food' },
      { description: 'MC Transport', amount: '7.25', category: 'Transport' },
      { description: 'MC Health', amount: '30.00', category: 'Health' },
    ],
    expectedCount: BASELINE.count + 3,
    expectedTotal: BASELINE.total + 49.75,
    expectedByCategory: {
      Food: { rows: 3, total: BASELINE.seededByCategory.Food + 12.5 },
      Transport: { rows: 3, total: BASELINE.seededByCategory.Transport + 7.25 },
      Health: { rows: 3, total: BASELINE.seededByCategory.Health + 30 },
    },
  },
  {
    id: 'mc-posting-under-active-filter',
    purpose: 'post a Shopping line while the Food filter is active; clearing the filter shows it',
    inputs: [{ description: 'MC hidden by filter', amount: '18.00', category: 'Shopping' }],
    expectedCount: BASELINE.count + 1,
    expectedTotal: BASELINE.total + 18,
    expectedByCategory: {
      Shopping: { rows: 3, total: BASELINE.seededByCategory.Shopping + 18 },
    },
  },
];
