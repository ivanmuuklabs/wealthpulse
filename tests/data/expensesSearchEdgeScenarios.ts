/**
 * Datasets for Expenses edge scenarios NOT in expensesScenarios.ts or
 * expensesFilterSortScenarios.ts: search semantics (literal text, no trim,
 * category-text and partial-date matches), empty category filter, singular
 * footer, filter persistence across months and sort ties.
 *
 * Data only: no spec consumes this file. Not executed. Expectations are derived
 * from reading ExpensesTab in src/App.jsx (main):
 *  - search: `description.toLowerCase().includes(q) || category.toLowerCase().includes(q) || date.includes(q)`
 *    with q = search.toLowerCase(); the query is NOT trimmed and is a plain substring
 *    (no regex).
 *  - category filter is exact; search and filter are ANDed.
 *  - `search`/`catFilter`/sort are component state; selecting another month only
 *    changes `selectedMonth`, so filters are expected to persist (unverified in browser).
 *  - footer text: `${n} transaction${n !== 1 ? "s" : ""}`.
 *  - sort uses Array.sort (stable): equal keys keep the incoming order (date desc by default).
 *
 * Seeded rows are random; every expectation is about the "QA-" rows added here.
 * Assert visibility/hiddenness of those rows rather than exact counts/totals
 * unless the query can only match them.
 */
import type { ExpenseInput } from './expensesScenarios';

export const EDGE_SEED: ExpenseInput[] = [
  { description: 'QA-Dot.Test', amount: '12.00', category: 'Utilities', date: '2026-03-12' },
  { description: 'QA-Plain', amount: '20.00', category: 'Health', date: '2026-03-18' },
  { description: 'QA-Twin A', amount: '33.33', category: 'Shopping', date: '2026-03-20' },
  { description: 'QA-Twin B', amount: '33.33', category: 'Shopping', date: '2026-03-20' },
];

export interface EdgeSearchScenario {
  id: string;
  purpose: string;
  /** Optional category filter applied before searching. */
  category?: 'All' | 'Food' | 'Shopping' | 'Housing' | 'Health' | 'Utilities';
  query: string;
  expectVisible: string[];
  expectHidden: string[];
  /** Exact count/total only when the query cannot match seeded rows. */
  exactCount?: number;
  exactTotal?: number;
  note?: string;
}

export const EDGE_SEARCH_SCENARIOS: EdgeSearchScenario[] = [
  { id: 'edge-literal-dot', purpose: 'a dot is a literal character, not a regex wildcard', query: 'QA-Dot.Test', expectVisible: ['QA-Dot.Test'], expectHidden: ['QA-Plain', 'QA-Twin A', 'QA-Twin B'], exactCount: 1, exactTotal: 12 },
  { id: 'edge-dot-not-wildcard', purpose: '"QA-D.t" must NOT match "QA-Dot.Test" (would match if treated as regex)', query: 'QA-D.t', expectVisible: [], expectHidden: ['QA-Dot.Test', 'QA-Plain', 'QA-Twin A', 'QA-Twin B'], exactCount: 0, exactTotal: 0 },
  { id: 'edge-regex-metachar', purpose: 'regex metacharacters ".*" and "(" do not throw or match everything', query: 'QA-(', expectVisible: [], expectHidden: ['QA-Dot.Test', 'QA-Plain', 'QA-Twin A', 'QA-Twin B'], exactCount: 0, exactTotal: 0 },
  { id: 'edge-leading-space', purpose: 'query is not trimmed: a leading space finds nothing', query: ' qa-plain', expectVisible: [], expectHidden: ['QA-Plain'], exactCount: 0, exactTotal: 0, note: 'Characterization of current behaviour; desired policy (trim) unconfirmed.' },
  { id: 'edge-trailing-space', purpose: 'trailing space after the description also finds nothing', query: 'qa-plain ', expectVisible: [], expectHidden: ['QA-Plain'], exactCount: 0, exactTotal: 0, note: 'Characterization of current behaviour.' },
  { id: 'edge-category-text', purpose: 'search matches the category name of a row whose description does not contain it', query: 'health', expectVisible: ['QA-Plain'], expectHidden: ['QA-Dot.Test', 'QA-Twin A', 'QA-Twin B'], note: 'Seeded Health rows also match; assert only on QA rows.' },
  { id: 'edge-partial-date', purpose: 'a partial date fragment matches the row date text', query: '03-18', expectVisible: ['QA-Plain'], expectHidden: ['QA-Dot.Test', 'QA-Twin A', 'QA-Twin B'], note: 'Seeded rows dated 2026-03-18 may also match; assert only on QA rows.' },
  { id: 'edge-uppercase-query', purpose: 'upper-case query still matches (case-insensitive)', query: 'QA-PLAIN', expectVisible: ['QA-Plain'], expectHidden: ['QA-Dot.Test', 'QA-Twin A', 'QA-Twin B'], exactCount: 1, exactTotal: 20 },
  { id: 'edge-housing-empty', purpose: 'a category filter with no QA rows is empty under the QA- search (Housing)', category: 'Housing', query: 'QA-', expectVisible: [], expectHidden: ['QA-Dot.Test', 'QA-Plain', 'QA-Twin A', 'QA-Twin B'], exactCount: 0, exactTotal: 0 },
  { id: 'edge-singular-footer', purpose: 'exactly one match renders the singular "1 transaction"', category: 'Utilities', query: 'QA-', expectVisible: ['QA-Dot.Test'], expectHidden: ['QA-Plain', 'QA-Twin A', 'QA-Twin B'], exactCount: 1, exactTotal: 12 },
  { id: 'edge-twins-total', purpose: 'two equal-amount rows sum exactly (33.33 x 2) in the filtered total', category: 'Shopping', query: 'QA-Twin', expectVisible: ['QA-Twin A', 'QA-Twin B'], expectHidden: ['QA-Dot.Test', 'QA-Plain'], exactCount: 2, exactTotal: 66.66 },
];

export interface FilterPersistenceScenario {
  id: string;
  purpose: string;
  category: 'Food' | 'Shopping';
  query: string;
  /** Row added in another month while the filter is active. */
  add: ExpenseInput;
  addMonth: 'Jan' | 'Feb';
  /** Expected: filter + query persist after switching months (component state). */
  expectCategoryAfterSwitch: string;
  expectQueryAfterSwitch: string;
  /** Visible after switching to addMonth only if it matches the persisted filter. */
  expectVisibleAfterSwitch: boolean;
  note: string;
}

export const FILTER_PERSISTENCE_SCENARIOS: FilterPersistenceScenario[] = [
  {
    id: 'persist-filter-hides-nonmatching-row',
    purpose: 'Food filter + "QA-" search persist when switching to Feb; a Shopping row in Feb stays hidden',
    category: 'Food',
    query: 'QA-',
    add: { description: 'QA-FebShop', amount: '40.00', category: 'Shopping', date: '2026-02-10' },
    addMonth: 'Feb',
    expectCategoryAfterSwitch: 'Food',
    expectQueryAfterSwitch: 'QA-',
    expectVisibleAfterSwitch: false,
    note: 'Unverified in a browser: inferred from search/catFilter being ExpensesTab state not reset by selectedMonth.',
  },
  {
    id: 'persist-filter-shows-matching-row',
    purpose: 'Shopping filter + "QA-" search persist in Jan; a Shopping row in Jan is visible',
    category: 'Shopping',
    query: 'QA-',
    add: { description: 'QA-JanShop', amount: '40.00', category: 'Shopping', date: '2026-01-10' },
    addMonth: 'Jan',
    expectCategoryAfterSwitch: 'Shopping',
    expectQueryAfterSwitch: 'QA-',
    expectVisibleAfterSwitch: true,
    note: 'Unverified in a browser; same inference as above.',
  },
];

export interface SortTieScenario {
  id: string;
  purpose: string;
  column: 'Amount' | 'Date';
  clicks: 1 | 2;
  /** Rows compared; only the relative position of the non-tied row is asserted. */
  search: string;
  /** Rows that tie on the sort key (any relative order between them). */
  tiedGroup: string[];
  /** Row that must be before/after the tied group. */
  other: string;
  otherPosition: 'before' | 'after';
}

/** Sorting by Amount with QA-Twin A/B tied at 33.33; QA-Plain (20.00) is the non-tied row. */
export const SORT_TIE_SCENARIOS: SortTieScenario[] = [
  { id: 'sort-tie-amount-desc', purpose: 'amount desc: tied twins (33.33) come before QA-Plain (20.00)', column: 'Amount', clicks: 1, search: 'QA-', tiedGroup: ['QA-Twin A', 'QA-Twin B'], other: 'QA-Plain', otherPosition: 'after' },
  { id: 'sort-tie-amount-asc', purpose: 'amount asc: QA-Plain (20.00) comes before the tied twins', column: 'Amount', clicks: 2, search: 'QA-', tiedGroup: ['QA-Twin A', 'QA-Twin B'], other: 'QA-Plain', otherPosition: 'before' },
];
