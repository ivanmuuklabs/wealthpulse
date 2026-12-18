/**
 * Additional datasets for the Expenses tab, generated after PR #111 (negative search tests).
 * Complements expensesScenarios.ts and expensesSearchSortScenarios.ts. Data only: no spec consumes it yet.
 *
 * Basis: the search semantics documented in the header of expensesSearchSortScenarios.ts
 * (plain substring over description | category | date, applied on top of month + category)
 * and the seeded baseline from tests/helpers/expensesSetup.ts (15 lines / $1,382.00 per month,
 * all seeded lines dated the 1st). NOT executed and app source was not re-read for this file:
 * every `expected*` value is derived from those two documents. Entries with null expectations
 * or a `note` marked "Unverified" must be characterized before being asserted.
 */

import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

export interface FilterEdgeScenario {
  id: string;
  purpose: string;
  /** Lines to add before filtering (default date 2026-03-15 unless set). */
  seed?: ExpenseInput[];
  /** Month to view (default Mar). */
  month?: 'Jan' | 'Feb' | 'Mar';
  category?: ExpenseCategory;
  query: string;
  /** null = depends on seed data not verified; characterize before asserting. */
  expectedRows: number | null;
  expectedTotal: number | null;
  note?: string;
}

/**
 * Search must only look at description, category and date.
 * Amounts and month names are not searchable fields.
 */
export const SEARCH_FIELD_SCOPE_SCENARIOS: FilterEdgeScenario[] = [
  { id: 'fld-amount-not-searchable', purpose: 'amount "1200" (Rent) is not a searchable field', query: '1200', expectedRows: 0, expectedTotal: 0, note: 'Derived from the documented field list; confirm no seeded description contains "1200".' },
  { id: 'fld-month-name-not-searchable', purpose: 'dates are ISO, so a month name finds nothing', query: 'March', expectedRows: 0, expectedTotal: 0, note: 'Derived: date column is ISO (2026-03-01).' },
  { id: 'fld-year-fragment', purpose: 'year fragment matches the date field of every visible line', query: '2026', expectedRows: 15, expectedTotal: 1382, note: 'Derived: seeded lines are all dated 2026-MM-01.' },
  { id: 'fld-other-month-date-fragment', purpose: 'a Jan date fragment finds nothing while viewing Mar', query: '2026-01', expectedRows: 0, expectedTotal: 0 },
  { id: 'fld-sql-like-wildcard', purpose: '"%" and "_" are literal characters, not LIKE wildcards', query: '%', expectedRows: 0, expectedTotal: 0, note: 'Assumes no seeded description/category/date contains "%".' },
  { id: 'fld-html-query', purpose: 'markup typed into search is treated as text and finds nothing', query: '<script>', expectedRows: 0, expectedTotal: 0 },
];

/** Search + category + period combinations that must NOT return rows. */
export const COMBINED_NEGATIVE_SCENARIOS: FilterEdgeScenario[] = [
  { id: 'cmbn-category-excludes-housing', purpose: 'Housing line "Rent" must not appear under the Food filter', category: 'Food', query: 'Rent', expectedRows: 0, expectedTotal: 0 },
  { id: 'cmbn-feb-line-hidden-in-jan', purpose: 'Feb line searched while viewing Jan', seed: [{ description: 'Feb probe', amount: '12', date: '2026-02-10', category: 'Food' }], month: 'Jan', query: 'Feb probe', expectedRows: 0, expectedTotal: 0 },
  { id: 'cmbn-out-of-range-line-never-found', purpose: 'April line (in no period) is not found in any month', seed: [{ description: 'Apr probe', amount: '12', date: '2026-04-01' }], month: 'Mar', query: 'Apr probe', expectedRows: 0, expectedTotal: 0, note: 'Matches PR #76 characterization (accepted but in no period). Repeat for Jan and Feb.' },
  { id: 'cmbn-category-and-date', purpose: 'Health filter + date fragment of a Food line finds nothing', seed: [{ description: 'Food probe', amount: '9', date: '2026-03-28', category: 'Food' }], category: 'Health', query: '03-28', expectedRows: null, expectedTotal: null, note: 'Unverified: expected 0 if no seeded Health line is dated 03-28 (seeded lines are dated the 1st per the setup helper).' },
];

/** Extra period cut-offs not in PERIOD_SCENARIOS. */
export const PERIOD_EDGE_SCENARIOS = [
  { id: 'per-leap-day', purpose: 'Feb 29 of a leap year (2028) is accepted but in no period (outside Jan-Mar 2026)', input: { description: 'Leap day', amount: '10', date: '2028-02-29' } as ExpenseInput, visibleIn: null, note: 'Unverified: depends on whether the period filter compares year as well as month.' },
  { id: 'per-feb-29-nonleap', purpose: 'Feb 29 2026 does not exist; the app may reject it or roll it over', input: { description: 'Feb 29 2026', amount: '10', date: '2026-02-29' } as ExpenseInput, visibleIn: null, note: 'Unverified: a date input normally blocks it; characterize before asserting.' },
  { id: 'per-same-day-multi-month-total', purpose: 'one $10 line on each month boundary: each month total moves by exactly $10', inputs: [
      { description: 'Boundary Jan', amount: '10', date: '2026-01-31' },
      { description: 'Boundary Feb', amount: '10', date: '2026-02-01' },
      { description: 'Boundary Mar', amount: '10', date: '2026-03-01' },
    ] as ExpenseInput[], expectedPerMonthTotal: 1392, expectedPerMonthCount: 16, note: 'Derived: 1382 + 10 and 15 + 1 per month.' },
] as const;
