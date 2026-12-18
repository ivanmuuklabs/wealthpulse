import type { ExpenseInput } from './expensesScenarios';
import type { SearchScenario } from './expensesFilterSearchScenarios';

/**
 * Datasets for search/filter "collisions" on the Expenses tab, generated after PR #172.
 *
 * Gap vs. expensesFilterSearchScenarios.ts: that file only collides one description
 * ("Health") with a category name and posts a single row per scenario. These entries
 * cover a posted description that contains a SEEDED description ("Rent", "Netflix",
 * "Whole Foods"), a posted row in a seeded category whose name is searched, a date
 * string typed into a description, and several postings of the same description.
 *
 * Semantics assumed (same as the existing dataset header, from ExpensesTab in
 * src/App.jsx; not re-verified in a browser): month filter, then category filter, then
 * case-insensitive substring search on description OR category OR date; amounts are
 * not searched.
 *
 * Seed (tests/helpers/expensesSetup.ts, Math.random = 0), March view: 15 rows dated
 * 2026-03-01. Housing "Rent payment" 1x1200 | Food "Whole Foods" 2x8 | Transport
 * "Gas station" 2x5 | Entertainment "Movie tickets" 2x10 | Health "Pharmacy" 2x15 |
 * Utilities "Electric bill" 2x30 | Shopping "Amazon order" 2x15 | Subscriptions
 * "Netflix" 2x8. Default posting date: 2026-03-15.
 *
 * Data only: no spec consumes this file yet. Not executed. Empty-result footer totals
 * are intentionally not part of any entry (unverified).
 */

export interface CollisionScenario extends Omit<SearchScenario, 'post'> {
  /** Expenses posted (in order) before filter + search are applied. */
  posts: ExpenseInput[];
  /** Month being viewed; default Mar. */
  month?: 'Jan' | 'Feb' | 'Mar';
  /** Regression this entry would catch. */
  catches: string;
}

const REFUND: ExpenseInput = { description: 'Rent refund', amount: '25', category: 'Food' };
const GYM: ExpenseInput = { description: 'Gym pass', amount: '45', category: 'Health' };
const NETFLIX_GIFT: ExpenseInput = { description: 'Netflix gift', amount: '12.50', category: 'Shopping' };
const WF_RUN: ExpenseInput = { description: 'Whole Foods run', amount: '20', category: 'Food' };

/** Posted descriptions that contain a seeded description or category word. */
export const COLLISION_SCENARIOS: CollisionScenario[] = [
  { id: 'col-rent-all', purpose: '"rent" matches the seeded Housing row and the posted Food row', posts: [REFUND], categoryFilter: 'All', search: 'rent', expectedCount: 2, expectedTotal: 1225, catches: 'search ignores description of new rows, or only matches seeded rows' },
  { id: 'col-rent-food', purpose: 'under Food, "rent" returns only the posted Food row', posts: [REFUND], categoryFilter: 'Food', search: 'rent', expectedCount: 1, expectedTotal: 25, catches: 'Housing row leaks into the Food filter' },
  { id: 'col-rent-housing', purpose: 'under Housing, "rent" excludes the posted Food row', posts: [REFUND], categoryFilter: 'Housing', search: 'rent', expectedCount: 1, expectedTotal: 1200, catches: 'search overrides the category filter' },
  { id: 'col-netflix-all', purpose: '"netflix" matches 2 seeded Subscriptions rows + posted Shopping row', posts: [NETFLIX_GIFT], categoryFilter: 'All', search: 'netflix', expectedCount: 3, expectedTotal: 28.5, catches: 'footer total drops decimals or misses the new row' },
  { id: 'col-netflix-shopping', purpose: 'under Shopping, "netflix" returns only the posted row', posts: [NETFLIX_GIFT], categoryFilter: 'Shopping', search: 'netflix', expectedCount: 1, expectedTotal: 12.5, catches: 'seeded Subscriptions rows leak into Shopping' },
  { id: 'col-netflix-subscriptions', purpose: 'under Subscriptions, "netflix" excludes the posted Shopping row', posts: [NETFLIX_GIFT], categoryFilter: 'Subscriptions', search: 'netflix', expectedCount: 2, expectedTotal: 16, catches: 'category filter ignored for new rows' },
  { id: 'col-whole-foods-all', purpose: 'a posted description equal to a seeded one adds to the match count', posts: [WF_RUN], categoryFilter: 'All', search: 'whole foods', expectedCount: 3, expectedTotal: 36, catches: 'new rows missing from search results' },
  { id: 'col-gym-health-name', purpose: 'searching a category name returns a posted row whose description lacks it', posts: [GYM], categoryFilter: 'All', search: 'health', expectedCount: 3, expectedTotal: 75, catches: 'search limited to description text' },
  { id: 'col-gym-health-desc-miss', purpose: 'searching the posted description under another category is empty', posts: [GYM], categoryFilter: 'Food', search: 'gym pass', expectedCount: 0, expectedTotal: 0, catches: 'search overrides the category filter' },
  { id: 'col-date-in-description', purpose: 'a date string typed in a description matches by description even though the row date is 03-15', posts: [{ description: '2026-03-01 invoice', amount: '7', category: 'Food' }], categoryFilter: 'All', search: '2026-03-01', expectedCount: 16, expectedTotal: 1389, catches: 'date-only matching excludes description matches', note: 'Relies on OR-matching of description and date.' },
];

/** Several postings of the same description in one session. */
export const MULTI_POSTING_SCENARIOS: CollisionScenario[] = [
  { id: 'multi-same-desc', purpose: 'two postings of one description are both listed and summed', posts: [{ description: 'Team lunch', amount: '10', category: 'Food' }, { description: 'Team lunch', amount: '15', category: 'Food' }], categoryFilter: 'All', search: 'team lunch', expectedCount: 2, expectedTotal: 25, catches: 'duplicate descriptions collapsed or total miscomputed' },
  { id: 'multi-same-desc-food-filter', purpose: 'Food filter shows the 2 seeded + 2 posted Food rows', posts: [{ description: 'Team lunch', amount: '10', category: 'Food' }, { description: 'Team lunch', amount: '15', category: 'Food' }], categoryFilter: 'Food', search: '', expectedCount: 4, expectedTotal: 41, catches: 'filtered subtotal ignores new rows' },
  { id: 'multi-split-categories', purpose: 'same description in two categories: each category filter shows one', posts: [{ description: 'Shared cost', amount: '20', category: 'Food' }, { description: 'Shared cost', amount: '30', category: 'Transport' }], categoryFilter: 'Transport', search: 'shared cost', expectedCount: 1, expectedTotal: 30, catches: 'category filter returns rows of both categories' },
  { id: 'multi-feb-view', purpose: 'a Feb-dated Health posting is found by "health" in the Feb view (seed Feb has the same 2 Health rows)', posts: [{ description: 'Feb checkup', amount: '18', category: 'Health', date: '2026-02-05' }], month: 'Feb', categoryFilter: 'All', search: 'health', expectedCount: 3, expectedTotal: 48, catches: 'postings not visible in their own month', note: 'Unverified: assumes the Feb seed mirrors March and the month selector can be switched before/after posting.' },
];
