/**
 * Datasets generated after PR #173 for Expenses scenarios not yet present in
 * expensesScenarios.ts, expensesFilterSortScenarios.ts or
 * expensesNegativeFilterScenarios.ts:
 *  - which FIELDS the search box matches (category text, partial date text)
 *  - fields it should NOT match (amount text) -- assumption, see notes
 *  - search state surviving a category change / clearing the search
 *  - negative-search entries already in the PR #130 dataset that no spec uses yet
 *
 * Data only: no spec consumes this file. Not executed. Expectations follow the
 * ExpensesTab behaviour documented in expensesFilterSortScenarios.ts (search is a
 * case-insensitive substring over description, category OR date text; category
 * and search are ANDed; footer shows filtered count and total). Entries with a
 * `note` rely on assumptions not verified against src/App.jsx.
 *
 * Use with FILTER_SEED (QA-Alpha 10.00 Food 2026-03-05, QA-Beta 250.50 Shopping
 * 2026-03-20, QA-Gamma 99.99 Food 2026-03-12). Seeded rows are random, so each
 * query is combined with the "QA-" token via the assertions on `expectVisible`
 * / `expectHidden` (assert on added rows only, never on exact seeded counts).
 */
import { FILTER_SEED } from './expensesFilterSortScenarios';

export { FILTER_SEED };

export interface SearchFieldScenario {
  id: string;
  purpose: string;
  query: string;
  /** FILTER_SEED descriptions that must be visible. */
  expectVisible: string[];
  /** FILTER_SEED descriptions that must be hidden. */
  expectHidden: string[];
  note?: string;
}

/** Search matching on fields other than the description. */
export const SEARCH_FIELD_SCENARIOS: SearchFieldScenario[] = [
  { id: 'fld-category-text', purpose: 'search matches category text (Shopping row only)', query: 'Shopping', expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'] },
  { id: 'fld-category-lowercase', purpose: 'category match is case-insensitive', query: 'shopping', expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'] },
  { id: 'fld-date-month-prefix', purpose: 'partial date text (month prefix) matches all March seed rows', query: '2026-03-', expectVisible: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], expectHidden: [] },
  { id: 'fld-date-day-specific', purpose: 'full date matches only the row with that date', query: '2026-03-05', expectVisible: ['QA-Alpha'], expectHidden: ['QA-Beta', 'QA-Gamma'] },
  { id: 'fld-date-other-month', purpose: 'date text from another month matches none of the seed rows', query: '2026-01-', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'] },
  { id: 'fld-amount-text', purpose: 'amount text is not a searchable field', query: '250.50', expectVisible: [], expectHidden: ['QA-Beta'], note: 'Unverified: assumes search does not cover the amount. A seeded row could contain the same text in its date/description only if formatted so; seeded amounts are not asserted.' },
  { id: 'fld-currency-symbol', purpose: 'formatted amount ("$250.50") is not a searchable field', query: '$250.50', expectVisible: [], expectHidden: ['QA-Beta'], note: 'Unverified: same assumption as fld-amount-text.' },
];

export interface SearchStateScenario {
  id: string;
  purpose: string;
  /** Applied in order. */
  steps: Array<{ search?: string; category?: 'All' | 'Food' | 'Shopping' | 'Housing' }>;
  expectVisible: string[];
  expectHidden: string[];
}

/** Filter state transitions: the final combination must be the AND of what is set. */
export const SEARCH_STATE_SCENARIOS: SearchStateScenario[] = [
  { id: 'state-clear-search-after-empty', purpose: 'clearing a no-match search restores the rows', steps: [{ search: 'zzz-no-such-expense' }, { search: '' }], expectVisible: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], expectHidden: [] },
  { id: 'state-category-then-all', purpose: 'empty Shopping+QA-Alpha result recovers when category returns to All', steps: [{ category: 'Shopping', search: 'QA-Alpha' }, { category: 'All' }], expectVisible: ['QA-Alpha'], expectHidden: ['QA-Beta', 'QA-Gamma'] },
  { id: 'state-search-kept-on-category-change', purpose: 'search text stays applied when the category changes', steps: [{ search: 'QA-Beta' }, { category: 'Shopping' }], expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'] },
  { id: 'state-category-and-field-search', purpose: 'category AND category-text search for a different category is empty', steps: [{ category: 'Food', search: 'Shopping' }], expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'] },
];

/**
 * Entries from NEGATIVE_SEARCH_SCENARIOS (PR #130) that expenses.negative.datasets.spec.ts
 * (PR #173) does not consume. IDs reference that dataset; queries repeated for clarity.
 */
export const UNCONSUMED_NEGATIVE_SEARCH_IDS = [
  'neg-regex-alternation', // 'QA-Alpha|QA-Beta' must be literal
  'neg-regex-unbalanced', // 'QA-(' must not throw or crash the tab
  'neg-trailing-space', // 'QA-Alpha ' (note: unverified trimming)
  'neg-inner-space', // 'QA- Alpha'
  'neg-partial-reordered', // 'Alpha-QA'
  'neg-long-query', // 300-char query, layout intact
] as const;

/** Unconsumed negative category scenarios from PR #130. */
export const UNCONSUMED_NEGATIVE_CATEGORY_IDS = [
  'negcat-housing-qa',
  'negcat-health-qa',
  'negcat-food-beta',
  'negcat-shopping-gamma',
  'negcat-food-regex',
] as const;
