import { BASELINE, ExpenseCategory } from './expensesScenarios';

/**
 * Datasets generated after PR #128 (filter + search + period together).
 * Data only: no spec consumes this file yet. Complements expensesScenarios.ts
 * and expensesFilterScenarios.ts.
 *
 * Seeded ledger (tests/helpers/expensesSetup.ts, Math.random stubbed to 0):
 * every month (Jan/Feb/Mar 2026) holds the same 15 lines, all dated the 1st.
 * Seeded descriptions used (Rent, Netflix, per-category counts/totals) are the
 * ones already asserted in existing specs / PR #128. Not executed.
 */

export type Month = 'Jan' | 'Feb' | 'Mar';
export const MONTHS: readonly Month[] = ['Jan', 'Feb', 'Mar'];

/** Month -> ISO prefix shown in the Date column (seed year 2026). */
export const MONTH_PREFIX: Record<Month, string> = {
  Jan: '2026-01-',
  Feb: '2026-02-',
  Mar: '2026-03-',
};

export interface FilterSearchPeriodScenario {
  id: string;
  purpose: string;
  category: ExpenseCategory | 'All';
  search: string;
  /** Rows / total expected in EVERY month, since all months are seeded identically. */
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

/** Base combinations; expand with MONTHS via FILTER_SEARCH_PERIOD_MATRIX. */
export const FILTER_SEARCH_PERIOD_BASE: FilterSearchPeriodScenario[] = [
  { id: 'fsp-subs-netflix', purpose: 'category + search survive a period change (PR #128 test 1)', category: 'Subscriptions', search: 'netflix', expectedRows: 2, expectedTotal: 16 },
  { id: 'fsp-all-netflix', purpose: 'search alone after resetting category (PR #128 test 2)', category: 'All', search: 'netflix', expectedRows: 2, expectedTotal: 16 },
  { id: 'fsp-housing-rent', purpose: 'single-row result per month', category: 'Housing', search: 'Rent', expectedRows: 1, expectedTotal: BASELINE.seededByCategory.Housing },
  { id: 'fsp-all-health', purpose: 'category-name search equals the category subtotal in each month', category: 'All', search: 'health', expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Health },
  { id: 'fsp-food-housing-text', purpose: 'conflicting filter/search stays empty after a period change', category: 'Food', search: 'Housing', expectedRows: 0, expectedTotal: 0 },
  { id: 'fsp-no-hit', purpose: 'no-hit search gives empty state and $0.00 in every month', category: 'All', search: 'zzz-no-such-vendor', expectedRows: 0, expectedTotal: 0 },
];

/** Every base scenario x every month (18 cases). */
export const FILTER_SEARCH_PERIOD_MATRIX = FILTER_SEARCH_PERIOD_BASE.flatMap((s) =>
  MONTHS.map((month) => ({ ...s, month, datePrefix: MONTH_PREFIX[month] })),
);

/** Period-sequence walks: apply filter+search once, then switch months in order. */
export const PERIOD_WALKS: { id: string; months: Month[]; note?: string }[] = [
  { id: 'walk-forward', months: ['Jan', 'Feb', 'Mar'] },
  { id: 'walk-backward', months: ['Mar', 'Feb', 'Jan'] },
  { id: 'walk-roundtrip', months: ['Feb', 'Mar', 'Feb', 'Jan'], note: 'Result must be identical on each visit to the same month.' },
];

/**
 * Search by date text. Existing dataset notes say search also matches the date
 * column; expectations below follow from the seed (all lines dated the 1st of
 * their month) and are UNVERIFIED until run.
 */
export const DATE_SEARCH_SCENARIOS: {
  id: string;
  search: string;
  month: Month;
  expectedRows: number;
  note: string;
}[] = [
  { id: 'ds-own-month', search: '2026-02', month: 'Feb', expectedRows: BASELINE.count, note: 'Unverified: assumes search matches the ISO date text.' },
  { id: 'ds-other-month', search: '2026-01', month: 'Feb', expectedRows: 0, note: 'Unverified: Feb view must not show January lines.' },
];

/** Added expense interacting with an active filter+search (data for a future spec). */
export const ADD_UNDER_FILTER_SCENARIOS = [
  {
    id: 'auf-matching-netflix',
    purpose: 'new line matching both filter and search appears in the narrowed view',
    category: 'Subscriptions' as ExpenseCategory,
    search: 'netflix',
    month: 'Feb' as Month,
    input: { description: 'Netflix extra', amount: '5.00', category: 'Subscriptions' as ExpenseCategory, date: '2026-02-10' },
    expectedRows: 3,
    expectedTotal: 21,
    note: 'Unverified: assumes the active filter/search stay applied after saving.',
  },
  {
    id: 'auf-non-matching',
    purpose: 'new line not matching the search is hidden but the ledger still books it',
    category: 'Subscriptions' as ExpenseCategory,
    search: 'netflix',
    month: 'Feb' as Month,
    input: { description: 'Gym', amount: '30.00', category: 'Subscriptions' as ExpenseCategory, date: '2026-02-10' },
    expectedRows: 2,
    expectedTotal: 16,
    note: 'Unverified: see auf-matching-netflix.',
  },
];
