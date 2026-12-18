import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Datasets for empty-result and out-of-scope paths in the Expenses ledger,
 * generated after PR #163. Data only: no spec consumes this file yet.
 *
 * Behaviour derived from ExpensesTab in src/App.jsx (read, not executed):
 *  - the ledger shows only the selected month's lines (Jan-Mar 2026)
 *  - category filter is applied first, then search
 *  - search is case-insensitive and matches description OR category OR date text
 *  - an empty result renders "No transactions found", "0 transactions", "Total: $0.00"
 * Baseline: Math.random stubbed to 0 (tests/helpers/expensesSetup.ts), every
 * seeded line is dated the 1st of its month (2026-03-01 in March).
 */

export interface EmptyResultScenario {
  id: string;
  purpose: string;
  /** Optional line posted first (default date 2026-03-15, March). */
  posted?: ExpenseInput;
  filterCategory?: ExpenseCategory;
  searchTerm: string;
  expectedRows: number;
  expectedCount: string; // text of the "N transactions" footer
  expectedTotal: number;
  note?: string;
}

export const EMPTY_RESULT_SCENARIOS: EmptyResultScenario[] = [
  { id: 'empty-no-match-under-filter', purpose: 'nonexistent term under a category filter', filterCategory: 'Food', searchTerm: 'zzz-no-such-expense', expectedRows: 0, expectedCount: '0 transactions', expectedTotal: 0 },
  { id: 'empty-posted-other-category', purpose: 'posted Health line searched under Subscriptions filter', posted: { description: 'Gym pass', amount: '25.00', category: 'Health' }, filterCategory: 'Subscriptions', searchTerm: 'gym pass', expectedRows: 0, expectedCount: '0 transactions', expectedTotal: 0 },
  { id: 'empty-category-name-outside-filter', purpose: 'search matches the category field, but the filter excludes that category', filterCategory: 'Housing', searchTerm: 'food', expectedRows: 0, expectedCount: '0 transactions', expectedTotal: 0 },
  { id: 'empty-date-text-other-month', purpose: 'search by date text of a month that is not displayed (March view)', searchTerm: '2026-04', expectedRows: 0, expectedCount: '0 transactions', expectedTotal: 0, note: 'Search also matches the date string (t.date.includes(q)).' },
  { id: 'empty-search-case-insensitive-miss', purpose: 'upper-case miss term: case folding must not create false matches', filterCategory: 'Transport', searchTerm: 'ZZZ-MISS', expectedRows: 0, expectedCount: '0 transactions', expectedTotal: 0 },
];

/** Lines the app accepts (form closes) that must NOT change the March ledger. */
export interface OutOfPeriodScenario {
  id: string;
  purpose: string;
  input: ExpenseInput & { date: string };
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

export const OUT_OF_PERIOD_SCENARIOS: OutOfPeriodScenario[] = [
  { id: 'oop-april-first', purpose: 'first day after the March range', input: { description: 'April probe', amount: '10', category: 'Food', date: '2026-04-01' }, expectedRows: 15, expectedTotal: 1382 },
  { id: 'oop-dec-2025', purpose: 'day before the Jan range', input: { description: 'Dec probe', amount: '10', category: 'Food', date: '2025-12-31' }, expectedRows: 15, expectedTotal: 1382 },
  { id: 'oop-march-prior-year', purpose: 'same month, different year must not mix into March', input: { description: 'Mar 2025 probe', amount: '10', category: 'Food', date: '2025-03-15' }, expectedRows: 15, expectedTotal: 1382, note: 'Unverified: depends on getMonthTransactions comparing the year (not read).' },
];

/** Rejected saves: handleAdd returns early; form stays open, ledger unchanged. */
export const REJECTED_SAVE_SCENARIOS: { id: string; input: ExpenseInput }[] = [
  { id: 'rej-empty-desc', input: { description: '', amount: '25', category: 'Food' } },
  { id: 'rej-empty-amount', input: { description: 'No amount probe', amount: '', category: 'Food' } },
  { id: 'rej-both-empty', input: { description: '', amount: '' } },
];
