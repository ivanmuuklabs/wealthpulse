/**
 * Additional Expenses datasets, generated after PR #152 (happy-path search/sort spec).
 * Complements expensesScenarios.ts and expensesSearchSortScenarios.ts; every id here is new.
 * Data only: no spec consumes it yet.
 *
 * Basis: ExpensesTab in src/App.jsx (read on main):
 *  - search / category / sort / sort direction are component state of ExpensesTab, and the
 *    month buttons only dispatch SET_MONTH, so filters and sort are expected to PERSIST
 *    when the month changes (not reset);
 *  - changing the sort column resets the direction to desc; same column toggles;
 *  - search is a lower-cased substring match on description | category | date (YYYY-MM-DD);
 *  - footer reads "N transaction(s)" (singular for 1) and "Total: $x".
 * Seeded baseline (Math.random stubbed to 0, per tests/helpers/expensesSetup.ts): every
 * seeded line is dated the 1st of its month (day = floor(0*days)+1), so in March:
 * 15 lines / $1,382.00; "Rent payment" $1,200 (Housing); every other category has 2 lines.
 * NOT executed: expectations are derived from source reading; verify on first run.
 */

import { BASELINE } from './expensesScenarios';
import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

export interface FieldSearchScenario {
  id: string;
  purpose: string;
  seed?: ExpenseInput[];
  query: string;
  expectedRows: number;
  expectedTotal: number;
  /** Footer count text, when the singular/plural wording is the point of the case. */
  expectedCountText?: string;
  note?: string;
}

/** Search across the date column, whitespace handling, unicode and filtered totals. */
export const FIELD_SEARCH_SCENARIOS: FieldSearchScenario[] = [
  { id: 'fs-year-fragment', purpose: '"2026" matches the date column of every line in the month', query: '2026', expectedRows: BASELINE.count, expectedTotal: BASELINE.total },
  { id: 'fs-seeded-full-date', purpose: 'full seeded date matches all 15 seeded lines (all dated the 1st)', query: '2026-03-01', expectedRows: BASELINE.count, expectedTotal: BASELINE.total, note: 'Relies on the stubbed random placing every seeded line on day 01.' },
  { id: 'fs-default-added-date', purpose: 'an added line with the default date (03-15) is the only match for "03-15"', seed: [{ description: 'Default date probe', amount: '8' }], query: '03-15', expectedRows: 1, expectedTotal: 8 },
  { id: 'fs-other-month-not-matched', purpose: 'a Feb line is not found by its date while March is selected', seed: [{ description: 'Feb probe', amount: '6', date: '2026-02-20' }], query: '02-20', expectedRows: 0, expectedTotal: 0, note: 'Search applies on top of the selected month.' },
  { id: 'fs-trailing-space-hit', purpose: 'a trailing space is part of the query and still matches "Rent payment"', query: 'rent ', expectedRows: 1, expectedTotal: 1200 },
  { id: 'fs-double-space-miss', purpose: 'two spaces do not match any seeded description', query: 'rent  ', expectedRows: 0, expectedTotal: 0, note: 'No seeded description contains a double space.' },
  { id: 'fs-singular-count', purpose: 'single hit shows "1 transaction" (no plural s)', query: 'Rent', expectedRows: 1, expectedTotal: 1200, expectedCountText: '1 transaction' },
  { id: 'fs-plural-count', purpose: 'multiple hits show plural wording', query: 'whole', expectedRows: 2, expectedTotal: 16, expectedCountText: '2 transactions' },
  { id: 'fs-unicode-lowercase', purpose: 'non-ASCII description found with a lower-cased query', seed: [{ description: 'Café Müller', amount: '7.50' }], query: 'müller', expectedRows: 1, expectedTotal: 7.5 },
  { id: 'fs-filtered-float-total', purpose: 'filtered total of 0.10 + 0.20 is exactly $0.30', seed: [{ description: 'Float A', amount: '0.10' }, { description: 'Float B', amount: '0.20' }], query: 'float', expectedRows: 2, expectedTotal: 0.3 },
  { id: 'fs-category-via-added-line', purpose: 'search "health" also matches an added Health line whose description does not contain it', seed: [{ description: 'Zzz vendor', amount: '9', category: 'Health' }], query: 'health', expectedRows: 3, expectedTotal: 39 },
];

export interface SortEdgeScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  /** Ordered header clicks, e.g. ['Amount', 'Amount', 'Category']. */
  clickSequence: Array<'Date' | 'Amount' | 'Category'>;
  /** Optional search applied before sorting. */
  query?: string;
  /** Descriptions that must appear in this relative order. */
  expectedOrder: string[];
  note?: string;
}

/** Sorting edge cases not covered by SORT_SCENARIOS. */
export const SORT_EDGE_SCENARIOS: SortEdgeScenario[] = [
  { id: 'sortx-amount-numeric-not-lexical', purpose: '100 sorts above 9.99 on Amount desc (numeric, not text order)', seed: [{ description: 'Sort nine', amount: '9.99' }, { description: 'Sort hundred', amount: '100' }], clickSequence: ['Amount'], expectedOrder: ['Sort hundred', 'Sort nine'] },
  { id: 'sortx-category-asc', purpose: 'second Category click: Food before Utilities', seed: [{ description: 'Sort cat Food', amount: '4', category: 'Food' }, { description: 'Sort cat Utilities', amount: '4', category: 'Utilities' }], clickSequence: ['Category', 'Category'], expectedOrder: ['Sort cat Food', 'Sort cat Utilities'] },
  { id: 'sortx-column-change-resets-desc', purpose: 'switching column after an asc sort starts again at desc', seed: [{ description: 'Sort cat Food', amount: '4', category: 'Food' }, { description: 'Sort cat Utilities', amount: '4', category: 'Utilities' }], clickSequence: ['Amount', 'Amount', 'Category'], expectedOrder: ['Sort cat Utilities', 'Sort cat Food'] },
  { id: 'sortx-amount-with-search', purpose: 'Amount desc inside a search result orders only the matching lines', seed: [{ description: 'Health big', amount: '99', category: 'Health' }, { description: 'Health small', amount: '1', category: 'Health' }], clickSequence: ['Amount'], query: 'health', expectedOrder: ['Health big', 'Pharmacy', 'Health small'], note: 'Seeded Health lines are "Pharmacy" $15.00 each; 99 > 15 > 1.' },
  { id: 'sortx-equal-amounts-both-listed', purpose: 'two lines with equal amounts are both shown after an Amount sort (no order asserted)', seed: [{ description: 'Tie A', amount: '55' }, { description: 'Tie B', amount: '55' }], clickSequence: ['Amount'], query: 'tie ', expectedOrder: [], note: 'Assert row count 2 and total $110.00 only; tie order is not specified.' },
];

export interface FilterStateScenario {
  id: string;
  purpose: string;
  /** Filter set in March before the month switch. */
  category?: ExpenseCategory;
  query?: string;
  sort?: { column: 'Amount' | 'Category'; clicks: 1 | 2 };
  seed?: ExpenseInput[];
  /** Month selected afterwards. */
  switchTo: Month;
  expectedRows: number;
  expectedTotal: number;
  /** Description expected as the first row, when sort is part of the case. */
  expectedFirst?: string;
  note?: string;
}

/** Filter/sort state across a month switch (state lives in ExpensesTab, not reset by SET_MONTH). */
export const FILTER_STATE_SCENARIOS: FilterStateScenario[] = [
  { id: 'fst-category-persists-feb', purpose: 'Food filter stays active after switching to Feb', category: 'Food', switchTo: 'Feb', expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Food },
  { id: 'fst-search-persists-feb', purpose: 'search "rent" stays active after switching to Feb', query: 'rent', switchTo: 'Feb', expectedRows: 1, expectedTotal: 1200 },
  { id: 'fst-category-and-search-persist-jan', purpose: 'Health filter + search "pharmacy" survive a switch to Jan', category: 'Health', query: 'pharmacy', switchTo: 'Jan', expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Health },
  { id: 'fst-sort-persists-feb', purpose: 'Amount desc stays active in Feb: Rent payment ($1,200) is the first row', sort: { column: 'Amount', clicks: 1 }, switchTo: 'Feb', expectedRows: BASELINE.count, expectedTotal: BASELINE.total, expectedFirst: 'Rent payment' },
  { id: 'fst-added-line-stays-in-its-month', purpose: 'a Health line added in Mar is not counted when Health is filtered in Feb', category: 'Health', seed: [{ description: 'Mar health extra', amount: '25', category: 'Health' }], switchTo: 'Feb', expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Health },
];

/** Per-category filter on the seeded baseline (March): counts and totals derived from BASELINE. */
export const CATEGORY_FILTER_SCENARIOS = (
  Object.keys(BASELINE.seededByCategory) as ExpenseCategory[]
).map((category) => ({
  id: `catf-${category.toLowerCase()}`,
  purpose: `category filter "${category}" shows only its seeded lines`,
  category,
  expectedRows: category === 'Housing' ? 1 : 2,
  expectedTotal: BASELINE.seededByCategory[category],
}));

/** Category filter with an added line: the new line is included and the total moves by its amount. */
export const CATEGORY_FILTER_ADDED_LINE_SCENARIO = {
  id: 'catf-health-plus-added',
  purpose: 'Health filter includes an added Health line',
  category: 'Health' as ExpenseCategory,
  seed: { description: 'Dental extra', amount: '45.50', category: 'Health' as ExpenseCategory },
  expectedRows: 3,
  expectedTotal: BASELINE.seededByCategory.Health + 45.5,
};
