/**
 * Additional datasets for the Expenses tab, generated after PR #85.
 * Complements tests/data/expensesScenarios.ts (amounts, invalid input, text,
 * period cut-off, budgets, bulk, duplicates). Data only: no spec consumes it yet.
 *
 * Basis: ExpensesTab in src/App.jsx (read on main), where
 *  - search is `description | category | date` .includes(q.toLowerCase()), a plain
 *    substring match (not a regex), applied on top of the selected month + category;
 *  - sorting is by date | amount | category, first click = desc, second = asc;
 *  - ADD_TRANSACTION re-sorts by date desc only.
 * Seeded baseline (Math.random stubbed to 0, per tests/helpers/expensesSetup.ts and
 * existing specs): 15 lines / $1,382.00 per month; "Rent" = 1 line $1,200.00;
 * "Netflix" = 2 lines $16.00; "Health" (category) = 2 lines $30.00.
 * NOT executed: expectations are derived from source reading and existing specs.
 */

import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

export interface SearchScenario {
  id: string;
  purpose: string;
  /** Lines to add first (default date 2026-03-15 unless set). */
  seed?: ExpenseInput[];
  query: string;
  /** Expected number of visible rows / total; null = depends on seed data, assert in spec. */
  expectedRows: number | null;
  expectedTotal: number | null;
  note?: string;
}

/** Search behaviour: literal matching, special characters, field coverage. */
export const SEARCH_SCENARIOS: SearchScenario[] = [
  { id: 'srch-seeded-description', purpose: 'seeded description, singular count', query: 'Rent', expectedRows: 1, expectedTotal: 1200 },
  { id: 'srch-mixed-case', purpose: 'upper-case query matches lower-case data', query: 'NETFLIX', expectedRows: 2, expectedTotal: 16 },
  { id: 'srch-category-name', purpose: 'query equal to a category name matches via the category field', query: 'health', expectedRows: 2, expectedTotal: 30 },
  { id: 'srch-no-match', purpose: 'no hit: empty state, 0 transactions, $0.00', query: 'zzz-no-such-vendor', expectedRows: 0, expectedTotal: 0 },
  {
    id: 'srch-regex-chars-literal',
    purpose: 'regex metacharacters are matched literally (includes, not RegExp)',
    seed: [
      { description: 'Invoice (draft) [Q1] a+b', amount: '10' },
      { description: 'Invoice final', amount: '20' },
    ],
    query: '(draft) [q1] a+b',
    expectedRows: 1,
    expectedTotal: 10,
  },
  {
    id: 'srch-regex-wildcard-no-match',
    purpose: '".*" must not behave as a wildcard',
    query: '.*',
    expectedRows: 0,
    expectedTotal: 0,
    note: 'Assumes no seeded description/category/date contains ".*" (seed descriptions come from the fixed list in generateTransactions).',
  },
  {
    id: 'srch-date-fragment',
    purpose: 'date fragment matches the date column',
    seed: [{ description: 'Late invoice', amount: '5', date: '2026-03-28' }],
    query: '03-28',
    expectedRows: null,
    expectedTotal: null,
    note: 'Seeded lines could also fall on 03-28 depending on the stubbed random; existing spec asserts exactly 1 row, so treat as expected 1 but verify.',
  },
  {
    id: 'srch-added-line-then-search',
    purpose: 'a line added in-session is searchable immediately',
    seed: [{ description: 'Zeta Consulting', amount: '77.77' }],
    query: 'zeta',
    expectedRows: 1,
    expectedTotal: 77.77,
  },
  {
    id: 'srch-whitespace-only',
    purpose: 'whitespace-only query (not trimmed in source)',
    query: ' ',
    expectedRows: null,
    expectedTotal: null,
    note: 'Unverified: result depends on how many seeded descriptions contain a space; characterize before asserting.',
  },
];

export interface SortScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  column: 'Date' | 'Amount' | 'Category';
  /** Number of header clicks: 1 = desc (first click), 2 = asc. */
  clicks: 1 | 2;
  /** Descriptions of the seeded lines in the order they must appear relative to each other. */
  expectedOrder: string[];
}

/** Sorting with controlled, distinctive values so order is verifiable without seed knowledge. */
export const SORT_SCENARIOS: SortScenario[] = [
  {
    id: 'sort-amount-desc-extremes',
    purpose: 'largest added amount first, smallest later (first click = desc)',
    seed: [
      { description: 'Sort big', amount: '9999.99' },
      { description: 'Sort small', amount: '0.01' },
    ],
    column: 'Amount',
    clicks: 1,
    expectedOrder: ['Sort big', 'Sort small'],
  },
  {
    id: 'sort-amount-asc-extremes',
    purpose: 'second click reverses to ascending',
    seed: [
      { description: 'Sort big', amount: '9999.99' },
      { description: 'Sort small', amount: '0.01' },
    ],
    column: 'Amount',
    clicks: 2,
    expectedOrder: ['Sort small', 'Sort big'],
  },
  {
    id: 'sort-date-desc-boundaries',
    purpose: 'month-end line sorts before month-start line (date desc)',
    seed: [
      { description: 'Sort Mar 1', amount: '3', date: '2026-03-01' },
      { description: 'Sort Mar 31', amount: '3', date: '2026-03-31' },
    ],
    column: 'Date',
    clicks: 1,
    expectedOrder: ['Sort Mar 31', 'Sort Mar 1'],
  },
  {
    id: 'sort-date-asc-boundaries',
    purpose: 'date asc after two clicks puts month start first',
    seed: [
      { description: 'Sort Mar 1', amount: '3', date: '2026-03-01' },
      { description: 'Sort Mar 31', amount: '3', date: '2026-03-31' },
    ],
    column: 'Date',
    clicks: 2,
    expectedOrder: ['Sort Mar 1', 'Sort Mar 31'],
  },
  {
    id: 'sort-category-desc',
    purpose: 'category sorts alphabetically; desc puts Utilities before Food',
    seed: [
      { description: 'Sort cat Food', amount: '4', category: 'Food' },
      { description: 'Sort cat Utilities', amount: '4', category: 'Utilities' },
    ],
    column: 'Category',
    clicks: 1,
    expectedOrder: ['Sort cat Utilities', 'Sort cat Food'],
  },
];

/** Period isolation: a line added to one month must not leak into the others. */
export interface CrossPeriodScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** Month the line belongs to; the other two must be unchanged. */
  month: 'Jan' | 'Feb' | 'Mar';
  category: ExpenseCategory;
}

export const CROSS_PERIOD_SCENARIOS: CrossPeriodScenario[] = [
  { id: 'xp-jan-only', purpose: 'Jan line absent from Feb and Mar', input: { description: 'Jan only', amount: '40', date: '2026-01-15', category: 'Food' }, month: 'Jan', category: 'Food' },
  { id: 'xp-feb-only', purpose: 'Feb line absent from Jan and Mar', input: { description: 'Feb only', amount: '40', date: '2026-02-15', category: 'Food' }, month: 'Feb', category: 'Food' },
  { id: 'xp-mar-only', purpose: 'Mar line absent from Jan and Feb', input: { description: 'Mar only', amount: '40', date: '2026-03-15', category: 'Food' }, month: 'Mar', category: 'Food' },
];

/** Combined filters: search AND category AND period. */
export const COMBINED_FILTER_SCENARIOS = [
  {
    id: 'cmb-cat-and-search-hit',
    purpose: 'Food filter + search "whole" keeps only Food lines that match',
    category: 'Food' as ExpenseCategory,
    query: 'whole',
    expectedRows: 2,
    note: 'From existing spec expenses.search.filter.spec.ts (seeded baseline).',
  },
  {
    id: 'cmb-cat-and-search-empty',
    purpose: 'Food filter + search "rent" is empty (Rent is Housing)',
    category: 'Food' as ExpenseCategory,
    query: 'rent',
    expectedRows: 0,
  },
  {
    id: 'cmb-added-line-category-collision',
    purpose: 'description "Health" added under Food: search "health" returns the 2 Health lines plus this one',
    seed: { description: 'Health', amount: '11', category: 'Food' as ExpenseCategory },
    query: 'health',
    expectedRows: 3,
    expectedTotal: 41,
    note: 'Derived: 2 seeded Health lines ($30) + added $11.',
  },
];
