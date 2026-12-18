/**
 * Datasets for Expenses search boundaries NOT in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesSearchEdgeScenarios.ts:
 * amount is not searchable, other regex/wildcard characters, special-character
 * descriptions matched literally, categories not yet used in search data
 * (Transport / Entertainment / Subscriptions), whitespace inside a query,
 * and the "same description in two categories" collision.
 *
 * Data only: no spec consumes this file. Not executed; static review only.
 * Expectations rest on the ExpensesTab search logic documented in
 * expensesSearchEdgeScenarios.ts (read from src/App.jsx there, NOT re-verified
 * in this run):
 *   match = description.toLowerCase().includes(q) || category.toLowerCase().includes(q)
 *           || date.includes(q), with q = search.toLowerCase(), untrimmed, plain substring.
 *   category filter is exact; search and filter are ANDed.
 *
 * Seeded rows are random: assert visibility of the "QA-" rows only, and use
 * exact count/total only when the query can match nothing but these rows.
 * Items with `unverified` depend on an assumption about the app, not on a read.
 */
import type { ExpenseInput } from './expensesScenarios';

export const BOUNDARY_SEED: ExpenseInput[] = [
  { description: 'QA-Fare 15.55', amount: '15.55', category: 'Transport', date: '2026-03-08' },
  { description: 'QA-100% match', amount: '30.00', category: 'Entertainment', date: '2026-03-09' },
  { description: 'QA-Back\\slash', amount: '8.00', category: 'Subscriptions', date: '2026-03-10' },
  { description: 'QA-Two  Spaces', amount: '5.00', category: 'Transport', date: '2026-03-11' },
  { description: 'QA-Dup', amount: '7.00', category: 'Food', date: '2026-03-14' },
  { description: 'QA-Dup', amount: '7.00', category: 'Shopping', date: '2026-03-14' },
];

export interface BoundarySearchScenario {
  id: string;
  purpose: string;
  category?: 'All' | 'Food' | 'Shopping' | 'Transport' | 'Entertainment' | 'Subscriptions';
  query: string;
  expectVisible: string[];
  expectHidden: string[];
  /** Exact count/total only when the query cannot match seeded rows. */
  exactCount?: number;
  exactTotal?: number;
  unverified?: string;
}

export const BOUNDARY_SEARCH_SCENARIOS: BoundarySearchScenario[] = [
  { id: 'bnd-amount-not-searchable', purpose: 'amount is not a search field: "30.00" matches no QA row (only description, category, date are searched)', query: '30.00', expectVisible: [], expectHidden: ['QA-100% match'], unverified: 'Seeded descriptions/dates cannot contain "30.00", but this relies on amount not being searched; confirm in a browser.' },
  { id: 'bnd-amount-in-description', purpose: 'digits that appear in a description DO match (15.55 is both amount and description text)', query: 'fare 15.55', expectVisible: ['QA-Fare 15.55'], expectHidden: ['QA-100% match', 'QA-Back\\slash', 'QA-Two  Spaces', 'QA-Dup'], exactCount: 1, exactTotal: 15.55 },
  { id: 'bnd-percent-literal', purpose: '"%" is a literal character, not a SQL-style wildcard', query: '100%', expectVisible: ['QA-100% match'], expectHidden: ['QA-Fare 15.55', 'QA-Back\\slash', 'QA-Two  Spaces', 'QA-Dup'], exactCount: 1, exactTotal: 30 },
  { id: 'bnd-percent-no-wildcard', purpose: '"QA-%" must not act as a wildcard and match every QA row', query: 'QA-%', expectVisible: [], expectHidden: ['QA-Fare 15.55', 'QA-100% match', 'QA-Back\\slash', 'QA-Two  Spaces', 'QA-Dup'], exactCount: 0, exactTotal: 0 },
  { id: 'bnd-star-not-wildcard', purpose: '"QA-*" must not act as a glob/regex and match QA rows', query: 'QA-*', expectVisible: [], expectHidden: ['QA-Fare 15.55', 'QA-100% match', 'QA-Back\\slash', 'QA-Two  Spaces', 'QA-Dup'], exactCount: 0, exactTotal: 0 },
  { id: 'bnd-backslash-literal', purpose: 'a backslash in the query matches a backslash in the description', query: 'back\\slash', expectVisible: ['QA-Back\\slash'], expectHidden: ['QA-Fare 15.55', 'QA-100% match', 'QA-Two  Spaces', 'QA-Dup'], exactCount: 1, exactTotal: 8 },
  { id: 'bnd-lone-backslash', purpose: 'a lone "\\" (invalid regex escape) must not break the page', query: '\\', expectVisible: ['QA-Back\\slash'], expectHidden: ['QA-Fare 15.55', 'QA-100% match', 'QA-Two  Spaces', 'QA-Dup'], unverified: 'Seeded descriptions never contain a backslash; assert only on QA rows.' },
  { id: 'bnd-internal-double-space', purpose: 'internal whitespace is preserved: a double space matches, a single space does not', query: 'two  spaces', expectVisible: ['QA-Two  Spaces'], expectHidden: ['QA-Fare 15.55', 'QA-100% match', 'QA-Dup'], exactCount: 1, exactTotal: 5, unverified: 'Assumes the description input and the table render text without collapsing; DOM text assertions must use exact string matching, not normalized whitespace.' } as BoundarySearchScenario,
  { id: 'bnd-single-space-vs-double', purpose: '"two spaces" (single space) does not match the double-spaced description', query: 'two spaces', expectVisible: [], expectHidden: ['QA-Two  Spaces'], exactCount: 0, exactTotal: 0 },
  { id: 'bnd-category-transport', purpose: 'Transport category text matches rows whose description lacks it', query: 'transport', expectVisible: ['QA-Fare 15.55', 'QA-Two  Spaces'], expectHidden: ['QA-100% match', 'QA-Back\\slash', 'QA-Dup'], unverified: 'Seeded Transport rows also match; assert only on QA rows.' },
  { id: 'bnd-category-subscriptions-filter', purpose: 'Subscriptions filter + "QA-" shows only the backslash row', category: 'Subscriptions', query: 'QA-', expectVisible: ['QA-Back\\slash'], expectHidden: ['QA-Fare 15.55', 'QA-100% match', 'QA-Two  Spaces', 'QA-Dup'], exactCount: 1, exactTotal: 8 },
  { id: 'bnd-category-entertainment-filter', purpose: 'Entertainment filter + "QA-" shows only the percent row', category: 'Entertainment', query: 'QA-', expectVisible: ['QA-100% match'], expectHidden: ['QA-Fare 15.55', 'QA-Back\\slash', 'QA-Two  Spaces', 'QA-Dup'], exactCount: 1, exactTotal: 30 },
  { id: 'bnd-transport-two-rows-total', purpose: 'Transport filter + "QA-" sums two rows exactly (15.55 + 5.00)', category: 'Transport', query: 'QA-', expectVisible: ['QA-Fare 15.55', 'QA-Two  Spaces'], expectHidden: ['QA-100% match', 'QA-Back\\slash', 'QA-Dup'], exactCount: 2, exactTotal: 20.55 },
  { id: 'bnd-same-desc-two-categories-all', purpose: 'identical description in two categories: both rows visible with filter All', query: 'QA-Dup', expectVisible: ['QA-Dup'], expectHidden: ['QA-Fare 15.55', 'QA-100% match', 'QA-Back\\slash', 'QA-Two  Spaces'], exactCount: 2, exactTotal: 14 },
  { id: 'bnd-same-desc-food-only', purpose: 'identical description: Food filter shows exactly one of the two QA-Dup rows', category: 'Food', query: 'QA-Dup', expectVisible: ['QA-Dup'], expectHidden: ['QA-Fare 15.55', 'QA-100% match', 'QA-Back\\slash', 'QA-Two  Spaces'], exactCount: 1, exactTotal: 7 },
  { id: 'bnd-date-fragment-no-row', purpose: 'a date fragment no QA row has (2026-03-13) hides every QA row', query: '2026-03-13', expectVisible: [], expectHidden: ['QA-Fare 15.55', 'QA-100% match', 'QA-Back\\slash', 'QA-Two  Spaces', 'QA-Dup'], unverified: 'A seeded row may be dated 2026-03-13; assert only on QA rows, not count.' },
];
