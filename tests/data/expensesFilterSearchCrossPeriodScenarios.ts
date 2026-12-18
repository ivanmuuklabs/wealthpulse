import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Happy-path datasets for Expenses filter + search that PR #166 does not cover:
 * non-March periods and several postings accumulating in one category.
 * Generated after PR #166.
 *
 * Semantics (as documented in expensesFilterSearchScenarios.ts, from ExpensesTab
 * in src/App.jsx; not re-verified here): month filter first, then category filter,
 * then a case-insensitive substring search on description OR category OR date
 * (YYYY-MM-DD). Footer count/total reflect the filtered list.
 *
 * Seed (Math.random stubbed to 0): every month Jan/Feb/Mar 2026 holds the same
 * 15 rows dated the 1st of that month; Food = 2 rows / $16, Transport = 2 / $10,
 * month total $1,382. Default posting date is 2026-03-15.
 *
 * Data only; expected values are hand-computed, not executed.
 */

export type PeriodView = 'Jan' | 'Feb' | 'Mar';

export interface CrossPeriodScenario {
  id: string;
  purpose: string;
  /** Expenses posted (in order) before filtering. */
  posts: ExpenseInput[];
  /** Period button clicked before filtering. */
  month: PeriodView;
  categoryFilter: 'All' | ExpenseCategory;
  search: string;
  expectedCount: number;
  expectedTotal: number;
  note?: string;
}

const FEB_LUNCH: ExpenseInput = { description: 'Feb only', amount: '25', category: 'Food', date: '2026-02-10' };
const JAN_FUEL: ExpenseInput = { description: 'Jan 31 fuel', amount: '10', category: 'Transport', date: '2026-01-31' };

/** Postings dated outside March, viewed in their own period (all return >= 1 row). */
export const CROSS_PERIOD_SCENARIOS: CrossPeriodScenario[] = [
  { id: 'xp-feb-desc-search', purpose: 'February posting is found by description in the Feb view', posts: [FEB_LUNCH], month: 'Feb', categoryFilter: 'All', search: 'feb only', expectedCount: 1, expectedTotal: 25 },
  { id: 'xp-feb-food-filter', purpose: 'Feb Food filter shows 2 seeded rows + the posted one', posts: [FEB_LUNCH], month: 'Feb', categoryFilter: 'Food', search: '', expectedCount: 3, expectedTotal: 41 },
  { id: 'xp-feb-date-search-new', purpose: 'posted date 2026-02-10 is searchable and isolates the new row', posts: [FEB_LUNCH], month: 'Feb', categoryFilter: 'All', search: '02-10', expectedCount: 1, expectedTotal: 25 },
  { id: 'xp-feb-date-search-seed', purpose: 'seed date 02-01 still returns only the 15 seeded Feb rows', posts: [FEB_LUNCH], month: 'Feb', categoryFilter: 'All', search: '02-01', expectedCount: 15, expectedTotal: 1382 },
  { id: 'xp-mar-unaffected', purpose: 'a February posting does not change the March view', posts: [FEB_LUNCH], month: 'Mar', categoryFilter: 'All', search: '', expectedCount: 15, expectedTotal: 1382 },
  { id: 'xp-jan-last-day-transport', purpose: 'Jan 31 posting appears in Jan under Transport + description search', posts: [JAN_FUEL], month: 'Jan', categoryFilter: 'Transport', search: 'jan 31', expectedCount: 1, expectedTotal: 10 },
  { id: 'xp-jan-transport-total', purpose: 'Jan Transport subtotal includes the Jan 31 posting', posts: [JAN_FUEL], month: 'Jan', categoryFilter: 'Transport', search: '', expectedCount: 3, expectedTotal: 20 },
];

/** Several postings in one category: search narrows, filter subtotal accumulates (March view). */
export const MULTI_POST_SCENARIOS: CrossPeriodScenario[] = [
  {
    id: 'mp-team-search-all',
    purpose: 'two postings share a word; search returns both and their sum',
    posts: [
      { description: 'Team lunch', amount: '40.00', category: 'Food' },
      { description: 'Team dinner', amount: '60.00', category: 'Food' },
    ],
    month: 'Mar', categoryFilter: 'All', search: 'team', expectedCount: 2, expectedTotal: 100,
  },
  {
    id: 'mp-team-search-narrowed',
    purpose: 'a longer query narrows to one of the two postings',
    posts: [
      { description: 'Team lunch', amount: '40.00', category: 'Food' },
      { description: 'Team dinner', amount: '60.00', category: 'Food' },
    ],
    month: 'Mar', categoryFilter: 'All', search: 'team d', expectedCount: 1, expectedTotal: 60,
  },
  {
    id: 'mp-food-subtotal',
    purpose: 'Food subtotal = 2 seeded ($16) + 2 posted ($100)',
    posts: [
      { description: 'Team lunch', amount: '40.00', category: 'Food' },
      { description: 'Team dinner', amount: '60.00', category: 'Food' },
    ],
    month: 'Mar', categoryFilter: 'Food', search: '', expectedCount: 4, expectedTotal: 116,
  },
  {
    id: 'mp-float-sum-in-filter',
    purpose: '0.10 + 0.20 posted to Food: filtered total must show exactly $16.30',
    posts: [
      { description: 'Float A', amount: '0.10', category: 'Food' },
      { description: 'Float B', amount: '0.20', category: 'Food' },
    ],
    month: 'Mar', categoryFilter: 'Food', search: '', expectedCount: 4, expectedTotal: 16.3,
    note: 'Display formatting must round the float sum (16 + 0.1 + 0.2) to $16.30.',
  },
  {
    id: 'mp-unicode-case',
    purpose: 'non-ASCII posted description is found with an upper-case query',
    posts: [{ description: 'Café Müller', amount: '7.50', category: 'Food' }],
    month: 'Mar', categoryFilter: 'All', search: 'CAFÉ', expectedCount: 1, expectedTotal: 7.5,
    note: 'Relies on JS toLowerCase on both sides; unverified against the app.',
  },
];
