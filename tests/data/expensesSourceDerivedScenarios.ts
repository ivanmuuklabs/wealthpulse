/**
 * Source-derived datasets for the Expenses tab, generated after PR #159.
 * Complements expensesScenarios.ts, expensesSearchSortScenarios.ts and
 * expensesFilterEdgeScenarios.ts. Data only: no spec consumes it yet.
 *
 * Basis: ExpensesTab, handleAdd, getMonthTransactions and generateTransactions in
 * src/App.jsx (read on `main`). With Math.random stubbed to 0 (tests/helpers/expensesSetup.ts)
 * every month seeds the first description of each category, all dated the 1st:
 *   Housing "Rent payment" 1200 | Food 2 x "Whole Foods" 8 | Transport 2 x "Gas station" 5
 *   Entertainment 2 x "Movie tickets" 10 | Health 2 x "Pharmacy" 15
 *   Utilities 2 x "Electric bill" 30 | Shopping 2 x "Amazon order" 15
 *   Subscriptions 2 x "Netflix" 8
 * NOT executed: expectations are derived by reading the source, not by running the app.
 *
 * Source facts used:
 *  - search: `if (search)` (no trim) then description | category | date `.includes(q.toLowerCase())`;
 *  - month filter: `date.startsWith("2026-MM")`, so the year IS compared;
 *  - handleAdd only checks `!fDesc || !fAmt`; the date is never validated;
 *  - the form's date state is initialised once (`2026-MM-15` of the month open when the
 *    tab mounted) and is NOT updated when the month buttons are clicked.
 */

import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/** Resolutions of entries left null/"Unverified" in the earlier datasets. */
export const RESOLVED_FROM_SOURCE = [
  { ref: 'expensesSearchSortScenarios.srch-whitespace-only', query: ' ', expectedRows: 11, expectedTotal: 1336,
    note: 'Not trimmed. Matches descriptions containing a space: Rent payment 1200 + 2 Whole Foods 16 + 2 Gas station 10 + 2 Movie tickets 20 + 2 Electric bill 60 + 2 Amazon order 30. Pharmacy and Netflix have no space.' },
  { ref: 'expensesFilterEdgeScenarios.cmbn-category-and-date', category: 'Health' as ExpenseCategory, query: '03-28', expectedRows: 0, expectedTotal: 0,
    note: 'Seeded Health lines are dated 03-01 and the added Food probe is excluded by the category filter.' },
  { ref: 'expensesFilterEdgeScenarios.per-leap-day', visibleIn: null,
    note: 'getMonthTransactions hard-codes 2026, so 2028-02-29 is in no period.' },
  { ref: 'expensesScenarios.per-prior-year-same-month', visibleIn: null,
    note: 'Same reason: 2025-03-15 does not appear under Mar.' },
] as const;

export interface CrossFieldSearchScenario {
  id: string;
  purpose: string;
  month?: Month;
  category?: ExpenseCategory;
  query: string;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

/** Whitespace, partial and cross-field matches on the seeded baseline (viewing Mar). */
export const CROSS_FIELD_SEARCH_SCENARIOS: CrossFieldSearchScenario[] = [
  { id: 'xf-or-across-fields', purpose: '"ent" matches a description (Rent payment) AND a category (Entertainment)', query: 'ent', expectedRows: 3, expectedTotal: 1220, note: 'Rent payment 1200 + 2 Entertainment lines 20. No other seeded description/category contains "ent".' },
  { id: 'xf-gas-description-only', purpose: '"gas" finds Transport "Gas station" lines; the app has a "Gas bill" description but it is not seeded with random=0', query: 'gas', expectedRows: 2, expectedTotal: 10 },
  { id: 'xf-trailing-space-kept', purpose: 'trailing space is part of the query: "rent " still matches "Rent payment"', query: 'rent ', expectedRows: 1, expectedTotal: 1200 },
  { id: 'xf-leading-space-misses', purpose: 'leading space is not trimmed: " rent" matches nothing', query: ' rent', expectedRows: 0, expectedTotal: 0 },
  { id: 'xf-double-space-misses', purpose: 'inner whitespace is literal: "rent  payment" (two spaces) matches nothing', query: 'rent  payment', expectedRows: 0, expectedTotal: 0 },
  { id: 'xf-day-fragment-all', purpose: '"-01" matches the date of every seeded line of the month', query: '-01', expectedRows: 15, expectedTotal: 1382 },
  { id: 'xf-full-date', purpose: 'full ISO date of the seeded day matches all 15 lines', query: '2026-03-01', expectedRows: 15, expectedTotal: 1382 },
  { id: 'xf-other-month-full-date', purpose: 'Feb date while viewing Mar finds nothing', query: '2026-02-01', expectedRows: 0, expectedTotal: 0 },
  { id: 'xf-category-filter-and-category-query', purpose: 'Food filter + query "food" (category name) keeps both Food lines', category: 'Food', query: 'food', expectedRows: 2, expectedTotal: 16, note: '"Whole Foods" also matches via description; same 2 rows.' },
  { id: 'xf-category-filter-mismatch-query', purpose: 'Utilities filter + query "netflix" (a Subscriptions line) is empty', category: 'Utilities', query: 'netflix', expectedRows: 0, expectedTotal: 0 },
];

export interface AddFormScenario {
  id: string;
  purpose: string;
  /** Month button clicked AFTER opening Expenses (tab mounted on Mar) and BEFORE opening the form. */
  switchToMonth?: Month;
  /** Category filter applied before adding. */
  filterCategory?: ExpenseCategory;
  input: ExpenseInput;
  /** Date the saved line actually gets when the date field is left untouched. */
  expectedSavedDate?: string;
  /** Month in which the line is visible after save; null = in none. */
  visibleIn: Month | null;
  /** Whether the line shows up in the list that is on screen right after saving. */
  visibleImmediately: boolean;
  note?: string;
}

/**
 * Add-form behaviours that follow from the source. The first two are likely defects:
 * the form date does not follow the selected month, and a line can be saved invisible.
 */
export const ADD_FORM_SCENARIOS: AddFormScenario[] = [
  { id: 'add-default-date-stale-after-month-switch', purpose: 'Open Expenses on Mar, click Jan, add a line without touching the date: it is saved as 2026-03-15 and is NOT shown in Jan', switchToMonth: 'Jan', input: { description: 'Stale date probe', amount: '21' }, expectedSavedDate: '2026-03-15', visibleIn: 'Mar', visibleImmediately: false, note: 'Derived from useState(fDate) being initialised once. Characterize; the desired policy (follow the viewed month) is assumed and unconfirmed.' },
  { id: 'add-default-date-no-switch', purpose: 'Control: without a month switch the default date is 2026-03-15 and the line is visible', input: { description: 'Default date probe', amount: '21' }, expectedSavedDate: '2026-03-15', visibleIn: 'Mar', visibleImmediately: true },
  { id: 'add-empty-date', purpose: 'Clearing the date input saves a line with an empty date: accepted, visible in no month', input: { description: 'No date probe', amount: '18', date: '' }, expectedSavedDate: '', visibleIn: null, visibleImmediately: false, note: 'handleAdd does not validate the date. Playwright can clear a date input with fill(""). Desired policy (reject) assumed.' },
  { id: 'add-hidden-by-category-filter', purpose: 'Line saved under a different category than the active filter is booked but not shown', filterCategory: 'Health', input: { description: 'Filtered-out probe', amount: '14', category: 'Food' }, expectedSavedDate: '2026-03-15', visibleIn: 'Mar', visibleImmediately: false, note: 'Visible after switching the filter to All or Food.' },
  { id: 'add-exponent-amount', purpose: 'number input accepts exponent notation; parseFloat("1e2") = 100', input: { description: 'Exponent probe', amount: '1e2' }, expectedSavedDate: '2026-03-15', visibleIn: 'Mar', visibleImmediately: true, note: 'Unverified in browser: whether fill() accepts "1e2" on type=number; expected row amount -$100.00.' },
  { id: 'add-form-reset-keeps-date', purpose: 'after Save the description/amount clear but the date and category stay as chosen', input: { description: 'Reset probe', amount: '5', date: '2026-01-20', category: 'Health' }, expectedSavedDate: '2026-01-20', visibleIn: 'Jan', visibleImmediately: false, note: 'Reopen the form and assert date = 2026-01-20 and category = Health, description and amount empty.' },
];

export interface TotalsIsolationScenario {
  id: string;
  purpose: string;
  inputs: ExpenseInput[];
  /** Per-month expectation {count,total} on the unfiltered Expenses list after adding. */
  expected: Record<Month, { rows: number; total: number }>;
}

/** Invisible lines must not leak into any month's count or total. */
export const TOTALS_ISOLATION_SCENARIOS: TotalsIsolationScenario[] = [
  { id: 'iso-out-of-range-lines', purpose: 'Dec 2025, Apr 2026, 2028 leap day and an empty date change no month', inputs: [
      { description: 'Iso Dec', amount: '50', date: '2025-12-31' },
      { description: 'Iso Apr', amount: '50', date: '2026-04-01' },
      { description: 'Iso leap', amount: '50', date: '2028-02-29' },
      { description: 'Iso empty', amount: '50', date: '' },
    ],
    expected: { Jan: { rows: 15, total: 1382 }, Feb: { rows: 15, total: 1382 }, Mar: { rows: 15, total: 1382 } } },
  { id: 'iso-one-per-month', purpose: 'a $25 line in each month moves each month by exactly one row and $25', inputs: [
      { description: 'Iso Jan', amount: '25', date: '2026-01-10' },
      { description: 'Iso Feb', amount: '25', date: '2026-02-10' },
      { description: 'Iso Mar', amount: '25', date: '2026-03-10' },
    ],
    expected: { Jan: { rows: 16, total: 1407 }, Feb: { rows: 16, total: 1407 }, Mar: { rows: 16, total: 1407 } } },
];

/** Seeded per-category filter figures per month (from SEED in tests/helpers/expensesSetup.ts). */
export const CATEGORY_FILTER_BASELINE: { category: ExpenseCategory; rows: number; total: number }[] = [
  { category: 'Housing', rows: 1, total: 1200 },
  { category: 'Food', rows: 2, total: 16 },
  { category: 'Transport', rows: 2, total: 10 },
  { category: 'Entertainment', rows: 2, total: 20 },
  { category: 'Health', rows: 2, total: 30 },
  { category: 'Utilities', rows: 2, total: 60 },
  { category: 'Shopping', rows: 2, total: 30 },
  { category: 'Subscriptions', rows: 2, total: 16 },
];
