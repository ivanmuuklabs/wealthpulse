import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';

/**
 * Datasets for Expenses search where the term can match more than one field
 * (description, category name, date) or collide with seeded descriptions.
 * Data only: no spec consumes this yet.
 *
 * Basis: ExpensesTab in src/App.jsx (main): search is a case-insensitive
 * substring test on description OR category OR date, ANDed with the category
 * filter; the footer shows "N transaction(s)" and the sum of the visible rows.
 *
 * Seed (Math.random stubbed to 0, tests/helpers/expensesSetup.ts), per month,
 * all dated the 1st (descriptions are index 0 of the generator lists):
 *   Housing        1 x 1200  "Rent payment"
 *   Food           2 x 8     "Whole Foods"
 *   Transport      2 x 5     "Gas station"
 *   Entertainment  2 x 10    "Movie tickets"
 *   Health         2 x 15    "Pharmacy"
 *   Utilities      2 x 30    "Electric bill"
 *   Shopping       2 x 15    "Amazon order"
 *   Subscriptions  2 x 8     "Netflix"
 *
 * Expected values are hand-derived from the figures above; NOT executed.
 */

/** Search on the untouched seed (March view, no filter, nothing posted). */
export interface SeedSearchScenario {
  id: string;
  purpose: string;
  search: string;
  expectedRows: number;
  expectedTotal: number;
}

export const SEED_SEARCH_COLLISION_SCENARIOS: SeedSearchScenario[] = [
  { id: 'ss-desc-and-category-same-row', purpose: '"food" matches Whole Foods via description AND category Food: each row counted once', search: 'food', expectedRows: 2, expectedTotal: 16 },
  { id: 'ss-desc-only', purpose: '"foods" matches the description only (category is "Food")', search: 'foods', expectedRows: 2, expectedTotal: 16 },
  { id: 'ss-category-only', purpose: '"entertain" matches the category name only (descriptions are Movie tickets)', search: 'entertain', expectedRows: 2, expectedTotal: 20 },
  { id: 'ss-desc-plus-category-mix', purpose: '"ent" matches Rent payment (description) plus both Entertainment rows (category)', search: 'ent', expectedRows: 3, expectedTotal: BASELINE.seededByCategory.Housing + BASELINE.seededByCategory.Entertainment },
  { id: 'ss-category-suffix-mix', purpose: '"ing" matches the Housing and Shopping category names, no description', search: 'ing', expectedRows: 3, expectedTotal: BASELINE.seededByCategory.Housing + BASELINE.seededByCategory.Shopping },
  { id: 'ss-desc-and-category-mix', purpose: '"tion" matches Gas station (description) and Subscriptions (category)', search: 'tion', expectedRows: 4, expectedTotal: BASELINE.seededByCategory.Transport + BASELINE.seededByCategory.Subscriptions },
  { id: 'ss-partial-desc-transport', purpose: 'a word inside a description ("gas") finds only that category', search: 'gas', expectedRows: 2, expectedTotal: 10 },
  { id: 'ss-partial-desc-utilities', purpose: 'a word inside a description ("bill") finds both Electric bill rows', search: 'bill', expectedRows: 2, expectedTotal: 60 },
  { id: 'ss-date-fragment-all-rows', purpose: 'every seeded row is dated the 1st, so "03-01" matches the whole March ledger', search: '03-01', expectedRows: BASELINE.count, expectedTotal: BASELINE.total },
];

/**
 * A posting whose description equals/overlaps seeded text under another
 * category. Search alone is category-agnostic; combined with the category
 * filter each side must be separated.
 */
export interface PostedCollisionScenario {
  id: string;
  purpose: string;
  posted: ExpenseInput & { category: ExpenseCategory };
  search: string;
  /** Rows/total with filter 'All'. */
  all: { rows: number; total: number };
  /** Rows/total per category filter, with the same search applied. */
  byFilter: Partial<Record<ExpenseCategory, { rows: number; total: number }>>;
  note?: string;
}

export const POSTED_COLLISION_SCENARIOS: PostedCollisionScenario[] = [
  {
    id: 'pc-seeded-description-other-category',
    purpose: 'a Food line described "Netflix" is found with the 2 Subscriptions rows, but not under the Subscriptions filter',
    posted: { description: 'Netflix', amount: '12.00', category: 'Food' },
    search: 'netflix',
    all: { rows: 3, total: 28 },
    byFilter: { Subscriptions: { rows: 2, total: 16 }, Food: { rows: 1, total: 12 } },
  },
  {
    id: 'pc-rent-description-in-transport',
    purpose: 'a Transport line described "Rent payment" must not inflate the Housing slice',
    posted: { description: 'Rent payment', amount: '50.00', category: 'Transport' },
    search: 'rent',
    all: { rows: 2, total: 1250 },
    byFilter: { Housing: { rows: 1, total: 1200 }, Transport: { rows: 1, total: 50 } },
  },
  {
    id: 'pc-description-is-other-category-name',
    purpose: 'a Food line described "Housing" matches search "housing" but is excluded by the Housing filter',
    posted: { description: 'Housing', amount: '25.00', category: 'Food' },
    search: 'housing',
    all: { rows: 2, total: 1225 },
    byFilter: { Housing: { rows: 1, total: 1200 }, Food: { rows: 1, total: 25 } },
  },
];
