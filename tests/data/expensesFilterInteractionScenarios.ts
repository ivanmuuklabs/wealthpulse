import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Datasets generated after PR #141. Data only: no spec consumes this file yet.
 * Targets behaviours not asserted by the existing expenses specs.
 *
 * Expectations are derived from ExpensesTab in src/App.jsx (read, not executed):
 *  - search is `toLowerCase().includes(q)` on description, category AND date, with NO trim
 *    and no regex handling (so spaces count and special characters are literal);
 *  - the category filter and search are component state that survive posting a line;
 *  - a posted line is shown only if it passes the active category filter AND search.
 *
 * Seeded figures assume tests/helpers/expensesSetup.ts (Math.random stubbed to 0):
 * 15 lines / $1,382.00 in March 2026, every line dated 2026-03-01. Seeded descriptions:
 * Rent payment, Whole Foods, Gas station, Movie tickets, Pharmacy, Electric bill,
 * Amazon order, Netflix. The new-expense form defaults to 2026-03-15 (March view).
 * Not executed or type-checked against a run.
 */

type Control = { category: ExpenseCategory | 'All'; search: string };

export interface SearchBoundaryScenario {
  id: string;
  purpose: string;
  search: string;
  expectedRows: number;
  expectedTotal: number;
}

/** Whitespace and date-fragment searches on the seeded March ledger (category All). */
export const SEARCH_BOUNDARY_SCENARIOS: SearchBoundaryScenario[] = [
  { id: 'sb-trailing-space', purpose: 'trailing space is part of the query: "Rent " still matches "Rent payment"', search: 'Rent ', expectedRows: 1, expectedTotal: BASELINE.seededByCategory.Housing },
  { id: 'sb-leading-space', purpose: 'leading space is not trimmed: " Rent" matches nothing', search: ' Rent', expectedRows: 0, expectedTotal: 0 },
  { id: 'sb-inner-double-space', purpose: 'double space inside a vendor name does not match the single-space description', search: 'Rent  payment', expectedRows: 0, expectedTotal: 0 },
  { id: 'sb-date-month', purpose: 'year-month fragment matches every March line', search: '2026-03', expectedRows: BASELINE.count, expectedTotal: BASELINE.total },
  { id: 'sb-date-other-month', purpose: 'February fragment in the March view matches nothing (period scope + date match)', search: '2026-02', expectedRows: 0, expectedTotal: 0 },
  { id: 'sb-date-other-year', purpose: 'same month of another year matches nothing', search: '2025-03', expectedRows: 0, expectedTotal: 0 },
  { id: 'sb-date-unseeded-day', purpose: 'a day no seeded line uses (all are the 1st) matches nothing', search: '03-15', expectedRows: 0, expectedTotal: 0 },
];

export interface PostWhileFilteredScenario {
  id: string;
  purpose: string;
  /** Controls set BEFORE posting; they must stay applied after the save. */
  active: Control;
  input: ExpenseInput;
  /** View right after the save, with the controls still applied. */
  afterSave: { rows: number; total: number; newLineVisible: boolean };
  /** View after resetting category to All and clearing the search. */
  afterReset: { rows: number; total: number };
}

const ALL_AFTER = (amount: number) => ({ rows: BASELINE.count + 1, total: BASELINE.total + amount });

/** Posting a line while a category filter and/or search is active. */
export const POST_WHILE_FILTERED_SCENARIOS: PostWhileFilteredScenario[] = [
  { id: 'pwf-hidden-by-category', purpose: 'line in another category is booked but hidden; subtotal unchanged', active: { category: 'Housing', search: '' }, input: { description: 'Farmers market', amount: '40', category: 'Food' }, afterSave: { rows: 1, total: BASELINE.seededByCategory.Housing, newLineVisible: false }, afterReset: ALL_AFTER(40) },
  { id: 'pwf-visible-in-category', purpose: 'line in the filtered category appears and moves the subtotal', active: { category: 'Food', search: '' }, input: { description: 'Farmers market', amount: '25', category: 'Food' }, afterSave: { rows: 3, total: BASELINE.seededByCategory.Food + 25, newLineVisible: true }, afterReset: ALL_AFTER(25) },
  { id: 'pwf-hidden-by-search', purpose: 'line that does not match the search is booked but hidden', active: { category: 'All', search: 'Rent' }, input: { description: 'Office supplies', amount: '30', category: 'Shopping' }, afterSave: { rows: 1, total: BASELINE.seededByCategory.Housing, newLineVisible: false }, afterReset: ALL_AFTER(30) },
  { id: 'pwf-matches-search', purpose: 'line that matches the search appears and moves the total', active: { category: 'All', search: 'Rent' }, input: { description: 'Rent deposit', amount: '500', category: 'Housing' }, afterSave: { rows: 2, total: BASELINE.seededByCategory.Housing + 500, newLineVisible: true }, afterReset: ALL_AFTER(500) },
  { id: 'pwf-search-ok-category-wrong', purpose: 'AND semantics on a new line: matches the search but not the category filter', active: { category: 'Housing', search: 'Rent' }, input: { description: 'Rent refund probe', amount: '10', category: 'Food' }, afterSave: { rows: 1, total: BASELINE.seededByCategory.Housing, newLineVisible: false }, afterReset: ALL_AFTER(10) },
];

export interface SortUnderFilterScenario {
  id: string;
  purpose: string;
  active: Control;
  input: ExpenseInput;
  /** Header clicks, in order, and the Amount of the first row after each. */
  sortClicks: Array<{ column: 'Amount'; firstRowAmount: number }>;
  expectedRows: number;
  expectedTotal: number;
}

/** Sorting must reorder only the filtered lines and keep the filtered total. */
export const SORT_UNDER_FILTER_SCENARIOS: SortUnderFilterScenario[] = [
  { id: 'suf-food-amount', purpose: 'Amount sort inside a category: largest first, then smallest first', active: { category: 'Food', search: '' }, input: { description: 'Farmers market', amount: '25', category: 'Food' }, sortClicks: [{ column: 'Amount', firstRowAmount: 25 }, { column: 'Amount', firstRowAmount: 8 }], expectedRows: 3, expectedTotal: BASELINE.seededByCategory.Food + 25 },
];

export interface CollisionScenario {
  id: string;
  purpose: string;
  active: Control;
  expectedRows: number;
  expectedTotal: number;
}

/**
 * A Food line whose DESCRIPTION is "Health" (amount 11) on top of the seeded ledger
 * (reuses desc-search-collision from expensesScenarios.ts). Search matches description
 * and category, so the line shows under search "health" but obeys the category filter.
 */
export const COLLISION_INPUT: ExpenseInput = { description: 'Health', amount: '11', category: 'Food' };

export const COLLISION_SCENARIOS: CollisionScenario[] = [
  { id: 'col-all', purpose: 'All + "health": 2 seeded Health lines plus the Food line named Health', active: { category: 'All', search: 'health' }, expectedRows: 3, expectedTotal: BASELINE.seededByCategory.Health + 11 },
  { id: 'col-food', purpose: 'Food + "health": only the Food line named Health', active: { category: 'Food', search: 'health' }, expectedRows: 1, expectedTotal: 11 },
  { id: 'col-health', purpose: 'Health + "health": the Food line is excluded by the category filter', active: { category: 'Health', search: 'health' }, expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Health },
];
