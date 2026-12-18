import { SEED } from '../helpers/expensesSetup';
import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

/**
 * Datasets for Expenses filter / search / "no residue" scenarios, generated after PR #161
 * (negative counterparts for PR #110). Complements tests/data/expensesScenarios.ts, which
 * covers amounts, invalid input, text, periods, budgets, bulk and duplicates.
 *
 * Data only: no spec consumes this file yet. Not executed.
 * Baseline: openExpensesSeeded (Math.random stubbed to 0), Mar period, SEED figures.
 * Seeded row descriptions were NOT read, so no dataset asserts on seeded descriptions.
 */

const CATEGORIES = Object.keys(SEED.byCategory) as ExpenseCategory[];

/**
 * A uniquely-described posting in `posted`, viewed under every OTHER category filter:
 * expect the row absent and the subtotal equal to that category's seed total.
 * Generalizes PR #161 tests 1-2 (Food shown under Housing / Transport) to all pairs.
 */
export const CROSS_CATEGORY_ABSENCE = CATEGORIES.flatMap((posted) =>
  CATEGORIES.filter((viewed) => viewed !== posted).map((viewed) => ({
    id: `xcat-${posted.toLowerCase()}-not-in-${viewed.toLowerCase()}`,
    input: { description: `Xcat ${posted}`, amount: '40.00', category: posted } as ExpenseInput,
    filter: viewed,
    expectedRows: SEED.byCategory[viewed].count,
    expectedTotal: SEED.byCategory[viewed].total,
  })),
);

/** Same posting is present under its own filter: seed count + 1, seed total + amount. */
export const OWN_CATEGORY_PRESENCE = CATEGORIES.map((category) => ({
  id: `own-${category.toLowerCase()}`,
  input: { description: `Own ${category}`, amount: '40.00', category } as ExpenseInput,
  filter: category,
  expectedRows: SEED.byCategory[category].count + 1,
  expectedTotal: SEED.byCategory[category].total + 40,
}));

/**
 * Search terms that must match nothing on the seeded ledger (empty state), then
 * clearing must restore 15 rows / $1,382.00. Terms are synthetic so they cannot
 * collide with seeded descriptions.
 */
export const NO_MATCH_SEARCHES = [
  { id: 'nomatch-plain', term: 'zzz-no-such-transaction' },
  { id: 'nomatch-numeric', term: '999999' },
  { id: 'nomatch-regex-chars', term: '.*[(' },
  { id: 'nomatch-html', term: '<script>' },
  { id: 'nomatch-long', term: 'q'.repeat(150) },
  { id: 'nomatch-unicode', term: '東京-zzz' },
].map((s) => ({
  ...s,
  expectedRows: 0,
  restoredRows: SEED.transactionsPerMonth,
  restoredTotal: SEED.totalPerMonth,
}));

/**
 * Rejected saves (known rejected today: empty description, empty amount) that must
 * leave the ledger untouched, with the filter they are attempted under.
 */
export const REJECTED_SAVES_UNDER_FILTER = (['All', 'Housing', 'Food', 'Transport'] as const).flatMap(
  (filter) =>
    [
      { reason: 'empty-amount', input: { description: 'Rejected A', amount: '', category: 'Food' } },
      { reason: 'empty-description', input: { description: '', amount: '40.00', category: 'Food' } },
    ].map((r) => ({
      id: `rej-${r.reason}-under-${filter.toLowerCase()}`,
      filter,
      input: r.input as ExpenseInput,
      expectedRowsAfterReturnToAll: SEED.transactionsPerMonth,
      expectedTotalAfterReturnToAll: SEED.totalPerMonth,
      searchTermMustFindNothing: r.input.description || undefined,
    })),
);

/**
 * Filter + search combined: a posting is found by its unique description only while the
 * matching category filter is active (or All); under another category it must be absent.
 */
export const FILTER_PLUS_SEARCH = [
  { id: 'fs-match', category: 'Food', filter: 'Food', term: 'combo lunch', expectedRows: 1 },
  { id: 'fs-case-insensitive', category: 'Food', filter: 'Food', term: 'COMBO LUNCH', expectedRows: 1, note: 'Assumes case-insensitive search (happy spec behaviour unverified).' },
  { id: 'fs-wrong-category', category: 'Food', filter: 'Housing', term: 'combo lunch', expectedRows: 0 },
  { id: 'fs-all', category: 'Food', filter: 'All', term: 'combo lunch', expectedRows: 1 },
].map((s) => ({
  ...s,
  input: { description: 'Combo lunch', amount: '25.00', category: s.category as ExpenseCategory } as ExpenseInput,
}));
