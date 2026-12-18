import { BASELINE, ExpenseCategory } from './expensesScenarios';

/**
 * Datasets generated after PR #158 (negative filter + search + period tests).
 * Data only: no spec consumes this file yet. Not executed or type-checked.
 *
 * Seed assumptions (tests/helpers/expensesSetup.ts, Math.random stubbed to 0):
 * every month (Jan, Feb, Mar 2026) holds the same 15 lines dated the 1st, so
 * seeded dates look like 2026-MM-01. "Rent" (Housing) and "Netflix"
 * (Subscriptions, 2 lines) are the only seeded descriptions already asserted
 * in tests/expenses.search.filter.spec.ts. Search matches description,
 * category and date (same spec); filter + search combine with AND.
 */

export type Month = 'Jan' | 'Feb' | 'Mar';

export interface PeriodFilterSearchScenario {
  id: string;
  purpose: string;
  category: ExpenseCategory | 'All';
  search: string;
  /** Period selected before the expectations are checked. */
  month: Month;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

const MONTHS: Month[] = ['Jan', 'Feb', 'Mar'];

/** Same narrowing must hold in every seeded month (seed is identical per month). */
export const PER_MONTH_NARROWING_SCENARIOS: PeriodFilterSearchScenario[] = MONTHS.flatMap((month) => [
  { id: `pm-${month.toLowerCase()}-subs-netflix`, purpose: 'Subscriptions + netflix keeps both lines in each month', category: 'Subscriptions' as const, search: 'netflix', month, expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Subscriptions },
  { id: `pm-${month.toLowerCase()}-housing-rent`, purpose: 'Housing + rent isolates the single rent line in each month', category: 'Housing' as const, search: 'rent', month, expectedRows: 1, expectedTotal: BASELINE.seededByCategory.Housing },
  { id: `pm-${month.toLowerCase()}-housing-netflix`, purpose: 'category/search that never co-occur stay empty in each month', category: 'Housing' as const, search: 'netflix', month, expectedRows: 0, expectedTotal: 0 },
]);

/**
 * Date-fragment search is scoped by the selected period: a fragment of another
 * month must not return rows (period filter applies first).
 */
export const DATE_FRAGMENT_SCENARIOS: PeriodFilterSearchScenario[] = [
  { id: 'df-feb-fragment-in-feb', purpose: 'Feb fragment in Feb view returns the whole Feb ledger', category: 'All', search: '2026-02', month: 'Feb', expectedRows: BASELINE.count, expectedTotal: BASELINE.total, note: 'Derived from "search also matches a date fragment"; seeded dates assumed 2026-02-01.' },
  { id: 'df-feb-fragment-in-mar', purpose: 'Feb fragment in Mar view is empty (period wins)', category: 'All', search: '2026-02', month: 'Mar', expectedRows: 0, expectedTotal: 0 },
  { id: 'df-jan-fragment-in-feb', purpose: 'Jan fragment in Feb view is empty', category: 'All', search: '2026-01', month: 'Feb', expectedRows: 0, expectedTotal: 0 },
  { id: 'df-fragment-with-category', purpose: 'Mar fragment + Utilities in Mar view = Utilities subtotal', category: 'Utilities', search: '2026-03', month: 'Mar', expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Utilities },
];

/**
 * Search text treated literally (no regex / wildcard semantics). Assumption
 * from PR #158: search is a plain substring match; not verified against src.
 */
export const LITERAL_SEARCH_SCENARIOS = [
  { id: 'lit-dot-star', search: 'netflix.*', expectedRows: 0 },
  { id: 'lit-dot', search: 'n.tflix', expectedRows: 0 },
  { id: 'lit-wildcard', search: '*', expectedRows: 0 },
  { id: 'lit-brackets', search: '[a-z]', expectedRows: 0 },
  { id: 'lit-backslash', search: '\\d', expectedRows: 0 },
  { id: 'lit-percent-sql', search: "%' OR 1=1 --", expectedRows: 0 },
  { id: 'lit-html', search: '<script>alert(1)</script>', expectedRows: 0 },
] as const;

/**
 * Whitespace in the search box. Expected rows are UNVERIFIED (depends on
 * whether the app trims the query); do not assert until confirmed in src/App.jsx.
 */
export const SEARCH_WHITESPACE_SCENARIOS = [
  { id: 'ws-only-space', search: ' ', note: 'Unverified: untrimmed single space may match descriptions containing a space.' },
  { id: 'ws-padded-netflix', search: '  netflix  ', note: 'Unverified: expected 2 rows only if the query is trimmed, else 0.' },
] as const;

/** Sequences of state changes: final state must equal applying only the last values. */
export const STATE_SEQUENCE_SCENARIOS = [
  { id: 'seq-search-then-period-back', steps: [{ category: 'Subscriptions', search: 'netflix', month: 'Feb' }, { month: 'Mar' }], expectedRows: 2, expectedTotal: 16 },
  { id: 'seq-empty-then-clear-search', steps: [{ category: 'Food', search: 'netflix' }, { search: '' }], expectedRows: BASELINE.seededByCategory.Food ? 2 : 0, expectedTotal: BASELINE.seededByCategory.Food },
  { id: 'seq-empty-then-reset-category', steps: [{ category: 'Food', search: 'netflix' }, { category: 'All' }], expectedRows: 2, expectedTotal: 16 },
  { id: 'seq-empty-then-clear-both', steps: [{ category: 'Housing', search: 'netflix', month: 'Jan' }, { category: 'All', search: '' }], expectedRows: BASELINE.count, expectedTotal: BASELINE.total, note: 'Period stays Jan; Jan ledger equals the seeded baseline.' },
] as const;

/**
 * Added expense interacting with an active filter + search in another period.
 * Expectations derive from "an expense dated in February ... shows in February"
 * in tests/expenses.add.spec.ts.
 */
export const ADDED_EXPENSE_VISIBILITY_SCENARIOS = [
  { id: 'add-feb-food-match', expense: { description: 'Feb lunch', amount: '12.00', category: 'Food', date: '2026-02-20' }, view: { category: 'Food', search: 'lunch', month: 'Feb' as Month }, expectedRows: 1, expectedTotal: 12 },
  { id: 'add-feb-not-in-mar', expense: { description: 'Feb lunch', amount: '12.00', category: 'Food', date: '2026-02-20' }, view: { category: 'Food', search: 'lunch', month: 'Mar' as Month }, expectedRows: 0, expectedTotal: 0 },
  { id: 'add-wrong-category', expense: { description: 'Feb lunch', amount: '12.00', category: 'Food', date: '2026-02-20' }, view: { category: 'Housing', search: 'lunch', month: 'Feb' as Month }, expectedRows: 0, expectedTotal: 0 },
] as const;
