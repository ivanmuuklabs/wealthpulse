/**
 * Datasets for the Expenses tab generated after PR #185 (negative-search data).
 * PR #185 covers only negative search; this file covers POSITIVE combined-filter
 * totals, multi-category postings, period-scoped reconciliation with Charts/Budgets,
 * and sorting interactions. Data only: no spec consumes it yet.
 *
 * Basis: existing datasets (expensesScenarios.ts, expensesSearchSortScenarios.ts) and
 * specs (expenses.reconciliation.spec.ts, expenses.sorting.spec.ts,
 * expenses.search.filter.spec.ts). App source (src/App.jsx) was NOT re-read this run.
 * Seeded baseline: 15 lines / $1,382.00 per month. NOT executed: verify in CI.
 * Entries with `note` carry unverified assumptions; `null` = characterize first.
 */

import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/** Split postings: same description under different categories. */
export interface FilterTotalScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  month?: Month; // default Mar
  category?: ExpenseCategory;
  query?: string;
  expectedRows: number | null;
  expectedTotal: number | null;
  regression: string;
  note?: string;
}

export const FILTER_TOTAL_SCENARIOS: FilterTotalScenario[] = [
  {
    id: 'ftot-search-spans-categories',
    purpose: 'one description under two categories: search returns both and totals them',
    seed: [
      { description: 'Split bill', amount: '10', category: 'Food' },
      { description: 'Split bill', amount: '20', category: 'Transport' },
    ],
    query: 'split bill',
    expectedRows: 2,
    expectedTotal: 30,
    regression: 'search de-duplicates by description or drops one category',
  },
  {
    id: 'ftot-search-and-category',
    purpose: 'same data under a Food filter keeps only the Food line',
    seed: [
      { description: 'Split bill', amount: '10', category: 'Food' },
      { description: 'Split bill', amount: '20', category: 'Transport' },
    ],
    category: 'Food',
    query: 'split bill',
    expectedRows: 1,
    expectedTotal: 10,
    regression: 'category filter ignored when search is active (AND becomes OR)',
  },
  {
    id: 'ftot-category-total-housing',
    purpose: 'category filter total = seeded category spend + posted line',
    seed: [{ description: 'Parking permit', amount: '35.50', category: 'Housing' }],
    category: 'Housing',
    expectedRows: 2, // seeded Rent + added line
    expectedTotal: BASELINE.seededByCategory.Housing + 35.5,
    regression: 'footer total computed from all lines instead of the filtered ones',
    note: 'Assumes Housing has exactly one seeded line (Rent, $1,200.00) per documented datasets.',
  },
  {
    id: 'ftot-category-filter-other-month',
    purpose: 'Feb line under Food is counted in Feb Food filter, not in Mar',
    seed: [{ description: 'Feb grocery run', amount: '42', date: '2026-02-10', category: 'Food' }],
    month: 'Feb',
    category: 'Food',
    query: 'feb grocery',
    expectedRows: 1,
    expectedTotal: 42,
    regression: 'period, category and search filters not combined correctly',
  },
  {
    id: 'ftot-search-date-with-category',
    purpose: 'date-fragment search combined with a category filter',
    seed: [
      { description: 'Late Food', amount: '8', date: '2026-03-28', category: 'Food' },
      { description: 'Late Shopping', amount: '9', date: '2026-03-28', category: 'Shopping' },
    ],
    category: 'Shopping',
    query: '03-28',
    expectedRows: null,
    expectedTotal: null,
    regression: 'date search ignores the category filter',
    note: 'Seeded lines may also fall on 03-28 under Shopping; assert the added Shopping line is present and the Food line absent rather than exact counts.',
  },
];

/** Cross-tab reconciliation: what a posting must do (and not do) on Budgets/Charts. */
export interface CrossTabScenario {
  id: string;
  purpose: string;
  inputs: ExpenseInput[];
  /** Month whose Charts/Budgets figures are checked. */
  month: Month;
  expectedTotalDelta: number;
  expectedCountDelta: number;
  /** Categories whose budget card must change, with the amount added. */
  changedCategories: Partial<Record<ExpenseCategory, number>>;
  regression: string;
  note?: string;
}

export const CROSS_TAB_SCENARIOS: CrossTabScenario[] = [
  {
    id: 'xtab-two-categories',
    purpose: 'a posting in two categories moves only those two budget cards',
    inputs: [
      { description: 'Gym pass', amount: '40', category: 'Health' },
      { description: 'Bus card', amount: '25', category: 'Transport' },
    ],
    month: 'Mar',
    expectedTotalDelta: 65,
    expectedCountDelta: 2,
    changedCategories: { Health: 40, Transport: 25 },
    regression: 'posting attributed to the wrong category or applied to every card',
  },
  {
    id: 'xtab-jan-line-not-in-mar',
    purpose: 'a January line changes Jan Charts/Budgets and leaves March untouched',
    inputs: [{ description: 'Jan equipment', amount: '300', date: '2026-01-20', category: 'Shopping' }],
    month: 'Jan',
    expectedTotalDelta: 300,
    expectedCountDelta: 1,
    changedCategories: { Shopping: 300 },
    regression: 'month scoping lost between Expenses and Budgets/Charts',
    note: 'Re-check Mar afterwards: total must stay at the seeded $1,382.00 and 15 transactions.',
  },
  {
    id: 'xtab-out-of-range-line',
    purpose: 'a Dec 2025 line (visible in no period) must not change any period KPI',
    inputs: [{ description: 'Dec leak probe', amount: '500', date: '2025-12-31', category: 'Shopping' }],
    month: 'Mar',
    expectedTotalDelta: 0,
    expectedCountDelta: 0,
    changedCategories: {},
    regression: 'out-of-range lines leak into period KPIs or budget cards',
    note: 'Unverified for Charts/Budgets: only the Expenses ledger behaviour (visibleIn: null) is documented for per-before-range.',
  },
  {
    id: 'xtab-large-total-format',
    purpose: 'a very large posting keeps thousands separators on the footer and KPIs',
    inputs: [{ description: 'Large invoice', amount: '9999999.99', category: 'Housing' }],
    month: 'Mar',
    expectedTotalDelta: 9999999.99,
    expectedCountDelta: 1,
    changedCategories: { Housing: 9999999.99 },
    regression: 'total formatting/precision breaks for 8-digit sums',
    note: 'Expected footer: $10,001,381.99 (1,382.00 + 9,999,999.99). Percentage on the Housing card is unverified at this magnitude.',
  },
  {
    id: 'xtab-cent-accumulation',
    purpose: '3 x 0.07 must add exactly $0.21 to the total, count and category',
    inputs: [
      { description: 'Cent A', amount: '0.07', category: 'Utilities' },
      { description: 'Cent B', amount: '0.07', category: 'Utilities' },
      { description: 'Cent C', amount: '0.07', category: 'Utilities' },
    ],
    month: 'Mar',
    expectedTotalDelta: 0.21,
    expectedCountDelta: 3,
    changedCategories: { Utilities: 0.21 },
    regression: 'floating-point drift in total/category sums (e.g. $1,382.21000000000001 or .20)',
    note: 'Float-trap variant of the existing 10 x 0.10 bulk case.',
  },
];

/** Sort interactions with filters and postings, using distinctive seed values. */
export interface SortInteractionScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  category?: ExpenseCategory;
  query?: string;
  column: 'Date' | 'Amount' | 'Category';
  clicks: 1 | 2;
  /** Seeded-line descriptions in required relative order; null = characterize. */
  expectedOrder: string[] | null;
  regression: string;
  note?: string;
}

export const SORT_INTERACTION_SCENARIOS: SortInteractionScenario[] = [
  {
    id: 'sint-amount-within-category',
    purpose: 'Amount desc inside a category filter orders only the filtered lines',
    seed: [
      { description: 'Food big', amount: '88', category: 'Food' },
      { description: 'Food small', amount: '1.5', category: 'Food' },
      { description: 'Shop huge', amount: '5000', category: 'Shopping' },
    ],
    category: 'Food',
    column: 'Amount',
    clicks: 1,
    expectedOrder: ['Food big', 'Food small'],
    regression: 'sort applied before/instead of the category filter, leaking Shopping lines',
    note: 'Also assert "Shop huge" is absent.',
  },
  {
    id: 'sint-amount-within-search',
    purpose: 'Amount asc on a search result orders only the matches',
    seed: [
      { description: 'Zeta alpha', amount: '70' },
      { description: 'Zeta beta', amount: '7' },
    ],
    query: 'zeta',
    column: 'Amount',
    clicks: 2,
    expectedOrder: ['Zeta beta', 'Zeta alpha'],
    regression: 'sorting resets or ignores the active search',
  },
  {
    id: 'sint-equal-amounts-stable',
    purpose: 'equal amounts both stay listed when sorted by Amount',
    seed: [
      { description: 'Tie one', amount: '77.77' },
      { description: 'Tie two', amount: '77.77' },
    ],
    column: 'Amount',
    clicks: 1,
    expectedOrder: null,
    regression: 'tied lines collapsed or dropped by the comparator',
    note: 'Relative order of ties is not specified; assert both rows present and row count 17.',
  },
  {
    id: 'sint-sort-after-posting',
    purpose: 'a line posted while Amount-desc is active appears in the correct sorted slot',
    seed: [{ description: 'Posted after sort', amount: '2000' }],
    column: 'Amount',
    clicks: 1,
    expectedOrder: null,
    regression: 'ADD_TRANSACTION re-sorts by date and breaks the active sort',
    note: 'Unverified: expensesSearchSortScenarios.ts documents that ADD_TRANSACTION re-sorts by date desc only. Sort first, then post, then characterize whether the $2,000.00 line is first.',
  },
];
