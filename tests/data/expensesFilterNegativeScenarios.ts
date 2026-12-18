/**
 * Datasets for negative filter/search paths on the Expenses tab, generated after PR #191.
 * Complements expensesScenarios.ts and expensesSearchSortScenarios.ts. Data only: no spec
 * consumes it yet. The 5 cases hard-coded in tests/expenses.filters.negative.extra.spec.ts
 * (`ren*`, `2026-01` on Mar, Food+`health`, empty amount with search, Housing on Feb+`netflix`)
 * are intentionally NOT repeated here.
 *
 * Basis (not re-verified against app source, NOT executed): search is a case-insensitive
 * substring match on description | category | date, applied on top of the selected month and
 * category. Seeded baseline (Math.random stubbed to 0, tests/helpers/expensesSetup.ts):
 * 15 lines / $1,382.00 per month, every seeded line dated the 1st of its month.
 * "Rent" = Housing, "Netflix" = 2 lines of $8 (Subscriptions, per the $16 / 2 lines figures).
 */

import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

export type Month = 'Jan' | 'Feb' | 'Mar';

/** Regex/glob/SQL-like metacharacters must be treated as literal text and match nothing. */
export const LITERAL_QUERY_NEGATIVES = [
  { id: 'lit-question-mark', purpose: '"?" is not a single-char wildcard ("r?nt" must not hit Rent)', query: 'r?nt' },
  { id: 'lit-pipe', purpose: '"|" is not regex alternation', query: 'rent|netflix' },
  { id: 'lit-anchors', purpose: '"^"/"$" are not regex anchors', query: '^Rent$' },
  { id: 'lit-backslash-d', purpose: 'regex class "\\d+" is not interpreted', query: '\\d+' },
  { id: 'lit-percent', purpose: '"%" is not a SQL LIKE wildcard', query: 'ren%' },
  { id: 'lit-trailing-dot', purpose: '"." is not "any char" ("rent." must not hit Rent)', query: 'rent.' },
].map((s) => ({
  ...s,
  expectedRows: 0 as const,
  expectedTotal: 0 as const,
  note: 'Assumes no seeded description/category/date contains these characters.',
}));

/** Date fragments of a different month never match while another period is selected. */
export const OTHER_PERIOD_DATE_NEGATIVES: { id: string; month: Month; query: string; expectedRows: 0 }[] = [
  { id: 'date-feb-on-mar', month: 'Mar', query: '2026-02', expectedRows: 0 },
  { id: 'date-mar-on-jan', month: 'Jan', query: '2026-03', expectedRows: 0 },
  { id: 'date-jan-on-feb', month: 'Feb', query: '2026-01', expectedRows: 0 },
  { id: 'date-prior-year-on-mar', month: 'Mar', query: '2025-03', expectedRows: 0 },
];

/** Category filter AND search: search text from another category's line must yield nothing. */
export const CATEGORY_SEARCH_MISMATCHES: {
  id: string;
  category: ExpenseCategory;
  query: string;
  expectedRows: 0;
}[] = [
  { id: 'cat-housing-netflix', category: 'Housing', query: 'netflix', expectedRows: 0 },
  { id: 'cat-subscriptions-rent', category: 'Subscriptions', query: 'rent', expectedRows: 0 },
  { id: 'cat-health-rent', category: 'Health', query: 'rent', expectedRows: 0 },
  { id: 'cat-entertainment-health', category: 'Entertainment', query: 'health', expectedRows: 0 },
  { id: 'cat-transport-housing', category: 'Transport', query: 'housing', expectedRows: 0 },
];

/**
 * Invalid adds while a search is active: the form must stay open, no row is created and the
 * filtered results/total stay as before (handleAdd early return on empty description/amount).
 */
export const INVALID_ADD_WITH_SEARCH = [
  {
    id: 'inv-search-empty-desc',
    search: 'Rent',
    input: { description: '', amount: '25' } as ExpenseInput,
    expectedRows: 1,
    expectedTotal: 1200,
  },
  {
    id: 'inv-search-empty-both',
    search: 'Netflix',
    input: { description: '', amount: '' } as ExpenseInput,
    expectedRows: 2,
    expectedTotal: 16,
  },
];

/** Added line outside every period: it must stay invisible even if the search text matches it. */
export const OUT_OF_RANGE_ADD_THEN_SEARCH = [
  {
    id: 'oor-dec-2025-search-hit-text',
    input: { description: 'Orphan Dec invoice', amount: '15', date: '2025-12-31' } as ExpenseInput,
    query: 'orphan',
    months: ['Jan', 'Feb', 'Mar'] as Month[],
    expectedRows: 0,
  },
  {
    id: 'oor-apr-2026-search-by-date',
    input: { description: 'Orphan Apr invoice', amount: '15', date: '2026-04-01' } as ExpenseInput,
    query: '2026-04',
    months: ['Jan', 'Feb', 'Mar'] as Month[],
    expectedRows: 0,
  },
];

/** Search + added line in another category: category filter must still exclude it. */
export const CATEGORY_FILTER_EXCLUDES_ADDED_LINE = {
  id: 'cat-filter-excludes-added',
  input: { description: 'Gym pass', amount: '30', category: 'Health' as ExpenseCategory } as ExpenseInput,
  filterCategory: 'Food' as ExpenseCategory,
  query: 'gym',
  expectedRows: 0,
  expectedTotal: 0,
};
