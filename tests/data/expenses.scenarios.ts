import type { Category, Month } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Datasets for data-driven Expenses tests. Data only: no browser logic.
 *
 * Deterministic baseline (see openExpensesSeeded): every month holds
 * SEED.transactionsPerMonth transactions totalling SEED.totalPerMonth, all dated
 * the 1st. The form defaults to 2026-03-15 (Mar). Only Jan-Mar 2026 are selectable.
 *
 * Datasets avoid inputs already covered by tests/expenses.add.spec.ts
 * (100.25, 0.01, 12.50, 40.50/59.50, 2026-02-20, 2026-03-28, 2026-04-10, one per
 * category at 10) and by tests/expenses.add.controls.gaps.spec.ts (-50, 0, '   ').
 *
 * `month`/`expectedTotalDelta` values are derived from the seed arithmetic and the
 * documented period behaviour; cases marked `verified: false` depend on app behaviour
 * not yet observed and should be confirmed on first run before being asserted.
 */

export interface AmountCase {
  title: string;
  description: string;
  amount: string;
  category: Category;
  /** Amount added to the March total once posted. */
  expectedTotalDelta: number;
  verified: boolean;
}

/** Amount boundaries and floating-point sensitive values (all in the default month, Mar). */
export const AMOUNT_CASES: AmountCase[] = [
  { title: 'large value keeps thousands separators', description: 'Capex purchase', amount: '1000000.00', category: 'Shopping', expectedTotalDelta: 1000000, verified: true },
  { title: 'sub-cent precision input (3 decimals)', description: 'Fuel fraction', amount: '19.999', category: 'Transport', expectedTotalDelta: 19.999, verified: false },
  { title: 'float-sensitive value 0.10', description: 'Float probe A', amount: '0.10', category: 'Food', expectedTotalDelta: 0.1, verified: true },
  { title: 'float-sensitive value 0.20', description: 'Float probe B', amount: '0.20', category: 'Food', expectedTotalDelta: 0.2, verified: true },
  { title: 'whole number without decimals', description: 'Flat fee', amount: '250', category: 'Utilities', expectedTotalDelta: 250, verified: true },
  { title: 'exponent notation accepted by number input', description: 'Exponent probe', amount: '1e2', category: 'Health', expectedTotalDelta: 100, verified: false },
];

export interface PeriodCase {
  title: string;
  date: string;
  visibleIn: Month | null; // null = visible in no selectable period
  description: string;
  amount: string;
  verified: boolean;
}

/** Month-boundary dates for period assignment. */
export const PERIOD_CASES: PeriodCase[] = [
  { title: 'first day of January', date: '2026-01-01', visibleIn: 'Jan', description: 'Jan 1 booking', amount: '30', verified: true },
  { title: 'last day of January', date: '2026-01-31', visibleIn: 'Jan', description: 'Jan 31 booking', amount: '31', verified: true },
  { title: 'last day of February (non-leap year)', date: '2026-02-28', visibleIn: 'Feb', description: 'Feb 28 booking', amount: '28', verified: true },
  { title: 'first day of March', date: '2026-03-01', visibleIn: 'Mar', description: 'Mar 1 booking', amount: '31', verified: true },
  { title: 'last day of March', date: '2026-03-31', visibleIn: 'Mar', description: 'Mar 31 booking', amount: '33', verified: true },
  // Outside the selectable window: characterised as visible nowhere (see PR #76 April test).
  { title: 'last day before the window (Dec 2025)', date: '2025-12-31', visibleIn: null, description: 'Dec 2025 booking', amount: '12', verified: false },
  { title: 'first day after the window (April)', date: '2026-04-01', visibleIn: null, description: 'Apr 1 booking', amount: '41', verified: false },
];

export interface DescriptionCase {
  title: string;
  description: string;
  verified: boolean;
}

/** Description content that must be stored and displayed verbatim. */
export const DESCRIPTION_CASES: DescriptionCase[] = [
  { title: 'ampersand and quotes', description: `Smith & Sons "Q1" 'fees'`, verified: true },
  { title: 'unicode accents and emoji', description: 'Café résumé ✈️', verified: true },
  { title: 'long text (120 chars)', description: 'L'.repeat(120), verified: false },
  { title: 'script tag text', description: '<script>alert(1)</script>', verified: true },
  { title: 'SQL-like text', description: `x'; DROP TABLE expenses;--`, verified: true },
];

export interface SearchCase {
  title: string;
  term: string;
  /** Expected number of March rows under the seeded data; null = not yet observed. */
  expectedRows: number | null;
  verified: boolean;
}

/** Search terms; counts come from SEED.byCategory (category matching is unverified). */
export const SEARCH_CASES: SearchCase[] = [
  { title: 'term with only spaces', term: '   ', expectedRows: null, verified: false },
  { title: 'regex character class', term: '[a-z]', expectedRows: 0, verified: false },
  { title: 'unmatched parenthesis does not break search', term: '(', expectedRows: 0, verified: false },
  { title: 'query matching nothing', term: 'zzzz-no-match', expectedRows: 0, verified: true },
];

export interface PostingBatch {
  title: string;
  postings: { description: string; amount: string; category: Category }[];
  expectedCount: number;
  expectedTotal: number;
}

/** Batches whose combined effect on count and total is exact arithmetic over the seed. */
export const POSTING_BATCHES: PostingBatch[] = [
  {
    title: 'three small postings in three categories',
    postings: [
      { description: 'Batch 1', amount: '0.10', category: 'Food' },
      { description: 'Batch 2', amount: '0.20', category: 'Transport' },
      { description: 'Batch 3', amount: '0.30', category: 'Health' },
    ],
    expectedCount: SEED.transactionsPerMonth + 3,
    expectedTotal: SEED.totalPerMonth + 0.6,
  },
  {
    title: 'duplicate description and amount are both posted',
    postings: [
      { description: 'Duplicate invoice', amount: '75.00', category: 'Utilities' },
      { description: 'Duplicate invoice', amount: '75.00', category: 'Utilities' },
    ],
    expectedCount: SEED.transactionsPerMonth + 2,
    expectedTotal: SEED.totalPerMonth + 150,
  },
];
