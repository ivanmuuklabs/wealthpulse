import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Expenses datasets added after PR #121. Data only: no spec consumes this file.
 * NOT executed or type-checked; expectations are derived from reading
 * `ExpensesTab` / `getMonthTransactions` in src/App.jsx (main):
 *  - `handleAdd` only guards `!fDesc || !fAmt`; the date is NOT validated, so a
 *    cleared date ('') or a date outside 2026 is posted and the form closes.
 *  - `getMonthTransactions` keeps rows whose date `startsWith('2026-MM')`, so such
 *    rows are visible in no month (the YEAR is part of the comparison).
 *  - search = case-insensitive substring on description OR category OR date; amounts
 *    are never searched.
 *
 * Seed (tests/helpers/expensesSetup.ts, Math.random stubbed to 0), identical per month,
 * every row dated the 1st. Descriptions (first entry of each pool in App.jsx):
 *   Housing "Rent payment" x1 (1200) | Food "Whole Foods" x2 (16)
 *   Transport "Gas station" x2 (10)  | Entertainment "Movie tickets" x2 (20)
 *   Health "Pharmacy" x2 (30)        | Utilities "Electric bill" x2 (60)
 *   Shopping "Amazon order" x2 (30)  | Subscriptions "Netflix" x2 (16)
 *   => 15 rows / $1,382.00 per month.
 *
 * Gap rationale (checked against the datasets in expensesScenarios.ts and the open
 * dataset PRs #96/#94/#89/#100/#124 as read; other open PRs were not all read):
 *  - cleared form date and a next-year date: PERIOD_SCENARIOS only has Dec-2025,
 *    Apr-2026 and Mar-2025; none posts an empty date or a year after 2026.
 *  - search terms that match the description of one category AND the category name
 *    of another (e.g. "ent"), a description that mimics a date, and a description
 *    equal to an amount string: existing search datasets use single-field terms.
 */

export type ViewMonth = 'Jan' | 'Feb' | 'Mar';

const SEED_MONTH = { rows: 15, total: 1382 } as const;

/* ---------- A. Postings whose date puts them outside every month ---------- */

export interface UnreachableDateScenario {
  id: string;
  purpose: string;
  input: ExpenseInput & { category: ExpenseCategory; date: string };
  /** The app currently accepts the posting (form closes, no validation error). */
  postedToday: true;
  /** Every month stays at the seed: the row is visible in none of them. */
  expectedPerMonth: Record<ViewMonth, { rows: number; total: number }>;
  /** Search term typed in March that must find nothing (the row is not in March). */
  searchTermInMar: string;
  note: string;
}

const ALL_MONTHS_AT_SEED: Record<ViewMonth, { rows: number; total: number }> = {
  Jan: { rows: SEED_MONTH.rows, total: SEED_MONTH.total },
  Feb: { rows: SEED_MONTH.rows, total: SEED_MONTH.total },
  Mar: { rows: SEED_MONTH.rows, total: SEED_MONTH.total },
};

export const UNREACHABLE_DATE_SCENARIOS: UnreachableDateScenario[] = [
  {
    id: 'date-cleared-row-vanishes',
    purpose: 'clearing the date input still posts the line, but it appears in no month',
    input: { description: 'Undated lamp', amount: '30.00', category: 'Shopping', date: '' },
    postedToday: true,
    expectedPerMonth: ALL_MONTHS_AT_SEED,
    searchTermInMar: 'undated lamp',
    note: 'Characterization of current behaviour (date not validated; user money silently disappears from every view). Desired policy is probably reject; unconfirmed. Clearing a type=date input via fill(\'\') is assumed to work in Playwright.',
  },
  {
    id: 'date-next-year-same-month',
    purpose: 'March of 2027 is not shown in March 2026 (month filter compares the year)',
    input: { description: 'Next-year groceries', amount: '18.40', category: 'Food', date: '2027-03-15' },
    postedToday: true,
    expectedPerMonth: ALL_MONTHS_AT_SEED,
    searchTermInMar: 'next-year groceries',
    note: 'Complements per-prior-year-same-month (2025-03-15), which is marked unverified; this is the year-after case.',
  },
  {
    id: 'date-next-year-january',
    purpose: 'January of 2027 does not leak into January 2026',
    input: { description: 'Next-year rent', amount: '640.00', category: 'Housing', date: '2027-01-10' },
    postedToday: true,
    expectedPerMonth: ALL_MONTHS_AT_SEED,
    searchTermInMar: 'next-year rent',
    note: 'Same as above for a different month; Jan view must stay at the seed too (check Jan/Feb/Mar, all unchanged).',
  },
];

/* ---------- B. Search terms spanning several fields (March, seed only) ---------- */

export interface CrossFieldSearchScenario {
  id: string;
  purpose: string;
  categoryFilter: 'All' | ExpenseCategory;
  searchTerm: string;
  expectedRows: number;
  expectedTotal: number;
  /** Seeded descriptions/categories that should be matched, for readable failures. */
  matches: string;
  note?: string;
}

export const CROSS_FIELD_SEARCH_SCENARIOS: CrossFieldSearchScenario[] = [
  {
    id: 'xfield-ent-desc-and-category',
    purpose: '"ent" matches the Housing description "Rent payment" and the Entertainment category name',
    categoryFilter: 'All',
    searchTerm: 'ent',
    expectedRows: 3,
    expectedTotal: 1220,
    matches: 'Rent payment (Housing, 1200) + 2 x Entertainment (20)',
  },
  {
    id: 'xfield-ent-under-housing-filter',
    purpose: 'same term under the Housing filter keeps only the description match',
    categoryFilter: 'Housing',
    searchTerm: 'ent',
    expectedRows: 1,
    expectedTotal: 1200,
    matches: 'Rent payment',
  },
  {
    id: 'xfield-ent-under-entertainment-filter',
    purpose: 'same term under the Entertainment filter keeps only the category-name match',
    categoryFilter: 'Entertainment',
    searchTerm: 'ent',
    expectedRows: 2,
    expectedTotal: 20,
    matches: '2 x Entertainment',
  },
  {
    id: 'xfield-ent-under-transport-filter',
    purpose: 'same term under a category with no match is empty',
    categoryFilter: 'Transport',
    searchTerm: 'ent',
    expectedRows: 0,
    expectedTotal: 0,
    matches: 'none',
  },
  {
    id: 'xfield-tion-desc-and-category',
    purpose: '"tion" matches the Transport description "Gas station" and the Subscriptions category name',
    categoryFilter: 'All',
    searchTerm: 'tion',
    expectedRows: 4,
    expectedTotal: 26,
    matches: '2 x Gas station (Transport, 10) + 2 x Subscriptions (16)',
  },
  {
    id: 'xfield-ing-two-category-names',
    purpose: '"ing" matches two category names (Housing, Shopping) and no description',
    categoryFilter: 'All',
    searchTerm: 'ing',
    expectedRows: 3,
    expectedTotal: 1230,
    matches: 'Housing (1200) + 2 x Shopping (30)',
    note: 'Assumes no other seeded description/category contains "ing" (checked by hand against the pools above).',
  },
];

/* ---------- C. Posted description that imitates another field ---------- */

export interface MimicFieldScenario {
  id: string;
  purpose: string;
  /** Posted in March with the default date 2026-03-15 unless `date` is set. */
  input: ExpenseInput & { category: ExpenseCategory };
  searchTerm: string;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

export const MIMIC_FIELD_SCENARIOS: MimicFieldScenario[] = [
  {
    id: 'mimic-other-month-date-in-description',
    purpose: 'a March line whose DESCRIPTION is a February date is found by that date text in March',
    input: { description: '2026-02-10', amount: '5.00', category: 'Food', date: '2026-03-15' },
    searchTerm: '2026-02',
    expectedRows: 1,
    expectedTotal: 5,
    note: 'Contrasts with the seed-only search "2026-02" that finds nothing in March (srch-other-month-date, PR #96).',
  },
  {
    id: 'mimic-amount-text-in-description',
    purpose: 'amount text is found only when it also appears in the description (amounts are not searched)',
    input: { description: '250.50', amount: '9.00', category: 'Food', date: '2026-03-15' },
    searchTerm: '250.50',
    expectedRows: 1,
    expectedTotal: 9,
    note: 'The posted amount is 9.00, not 250.50: the row matches through its description only.',
  },
  {
    id: 'mimic-amount-not-matched',
    purpose: 'searching the posted AMOUNT text finds nothing when the description does not contain it',
    input: { description: 'Plain note', amount: '250.50', category: 'Food', date: '2026-03-15' },
    searchTerm: '250.50',
    expectedRows: 0,
    expectedTotal: 0,
  },
];
