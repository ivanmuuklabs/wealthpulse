import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';

/**
 * Datasets for the Expenses search + category-filter flows touched by PR #96/#110
 * (tests/expenses.filter-search.*.spec.ts). Data only: no spec consumes this yet.
 *
 * Baseline: Math.random stubbed to 0 (tests/helpers/expensesSetup.ts), March view,
 * 15 rows / $1,382.00. Search matches description, category name and date text
 * (see tests/expenses.search.filter.spec.ts); it is case-insensitive and ANDed
 * with the category filter. Expected values are derived from those specs and the
 * seed figures; NOT executed.
 */

export interface PostedSearchScenario {
  id: string;
  purpose: string;
  posted: ExpenseInput;
  /** Search term typed after posting, with no category filter. */
  search: string;
  /** Category filter applied together with the search ('All' = none). */
  filter: ExpenseCategory | 'All';
  expectedRows: number;
  /** Expected footer total; null where it depends on seed rows not verified here. */
  expectedTotal: number | null;
  note?: string;
}

const lunch: ExpenseInput = { description: 'Team lunch', amount: '40.00', category: 'Food' };

/** A freshly posted expense searched/filtered in different ways. */
export const POSTED_SEARCH_SCENARIOS: PostedSearchScenario[] = [
  { id: 'ps-exact-lower', purpose: 'lowercase search finds the posting (case-insensitive)', posted: lunch, search: 'team lunch', filter: 'All', expectedRows: 1, expectedTotal: 40 },
  { id: 'ps-upper', purpose: 'uppercase search finds the posting', posted: lunch, search: 'TEAM LUNCH', filter: 'All', expectedRows: 1, expectedTotal: 40 },
  { id: 'ps-same-category-filter', purpose: 'search + matching category filter keeps the posting', posted: lunch, search: 'team lunch', filter: 'Food', expectedRows: 1, expectedTotal: 40 },
  { id: 'ps-other-category-filter', purpose: 'search + different category filter yields the empty state', posted: lunch, search: 'team lunch', filter: 'Housing', expectedRows: 0, expectedTotal: 0 },
  { id: 'ps-date-fragment', purpose: 'default form date (2026-03-15) is searchable by date fragment', posted: { description: 'Date probe', amount: '5.00', category: 'Food' }, search: '03-15', filter: 'All', expectedRows: 1, expectedTotal: 5, note: 'Assumes seeded rows are all dated the 1st (see expensesSetup), so only the posting matches.' },
  { id: 'ps-category-name-term', purpose: 'searching the category name returns seeded + posted rows of that category', posted: lunch, search: 'food', filter: 'All', expectedRows: BASELINE_FOOD_ROWS(), expectedTotal: BASELINE.seededByCategory.Food + 40, note: 'Search also matches category text; a description containing "food" would add rows.' },
  { id: 'ps-partial-word', purpose: 'partial word (substring) matches the posting', posted: lunch, search: 'lunch', filter: 'All', expectedRows: 1, expectedTotal: 40, note: 'Unverified: assumes substring matching (seen with "whole" and "Rent" in existing specs).' },
  { id: 'ps-different-words', purpose: 'different words must not match', posted: lunch, search: 'team dinner', filter: 'All', expectedRows: 0, expectedTotal: 0 },
];

function BASELINE_FOOD_ROWS(): number {
  // 2 seeded Food rows (SEED.byCategory.Food.count) + the posted one
  return 3;
}

/** Filter-round-trip checks: expected full-ledger figures after posting then resetting. */
export const FILTER_RESET_SCENARIOS = (
  Object.keys(BASELINE.seededByCategory) as ExpenseCategory[]
).map((category) => ({
  id: `fr-${category.toLowerCase()}`,
  purpose: `posting a Food expense then filtering ${category} and back to All restores the full ledger`,
  posted: lunch,
  filter: category,
  expectedFilteredTotal:
    category === 'Food' ? BASELINE.seededByCategory.Food + 40 : BASELINE.seededByCategory[category],
  expectedAllRows: BASELINE.count + 1,
  expectedAllTotal: BASELINE.total + 40,
}));

/** Search terms that must produce the empty state and a zero total on the seed. */
export const NO_HIT_SEARCH_TERMS = [
  { id: 'nh-nonsense', term: 'zzz-no-such-vendor' },
  { id: 'nh-wrong-category-combo', term: 'rent', filter: 'Food' as const, note: 'Rent exists only under Housing.' },
  { id: 'nh-whitespace-only', term: '   ', note: 'Unverified: the app may not trim the term, so expect no hits only if untrimmed text is matched literally.' },
];
