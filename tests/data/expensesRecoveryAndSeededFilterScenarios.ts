/**
 * Datasets generated after PR #194 for Expenses behaviours NOT in
 * expensesScenarios.ts, expensesFilterSortScenarios.ts,
 * expensesStateInteractionScenarios.ts or expensesFormSessionScenarios.ts:
 *  - recovery: a rejected save followed by a valid save on the SAME open form
 *  - seeded category filter: deterministic count/total per category using the
 *    Math.random()=0 seed (SEED in tests/helpers/expensesSetup.ts), no added rows
 *  - literal search: regex/wildcard characters are plain text (search is an
 *    "includes", per the notes in expensesStateInteractionScenarios.ts)
 *  - filtered total after an add under an active category filter
 *
 * Data only: no spec consumes this file. NOT executed; expectations derive from
 * the seed documentation in expensesSetup.ts and the behaviour notes in the
 * existing datasets (handleAdd returns early on empty description/amount;
 * search + category filter are ANDed; footer shows the FILTERED count/total).
 * Entries with a `note` are unverified or assume an unconfirmed policy.
 */
import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';
import { FILTER_SEED } from './expensesFilterSortScenarios';

export { FILTER_SEED };

export interface RejectThenSaveScenario {
  id: string;
  purpose: string;
  /** Rejected first attempt (form must stay open, no row added). */
  rejected: { description: string; amount: string };
  /** Completed on the same open form without reopening it. */
  completeWith: { description: string; amount: string };
  /** The saved row must be shown with this description and amount. */
  expectedRow: { description: string; display: string };
  /** Rows added in total across the whole scenario. */
  rowsAdded: 1;
  note?: string;
}

export const REJECT_THEN_SAVE_SCENARIOS: RejectThenSaveScenario[] = [
  { id: 'rec-empty-both-then-valid', purpose: 'after an all-empty rejected save, filling both fields and saving books exactly one row', rejected: { description: '', amount: '' }, completeWith: { description: 'QA-Recover', amount: '12.34' }, expectedRow: { description: 'QA-Recover', display: '-$12.34' }, rowsAdded: 1 },
  { id: 'rec-empty-desc-then-desc', purpose: 'amount typed, description missing: adding the description keeps the amount and saves', rejected: { description: '', amount: '25' }, completeWith: { description: 'QA-RecoverDesc', amount: '25' }, expectedRow: { description: 'QA-RecoverDesc', display: '-$25.00' }, rowsAdded: 1, note: 'Spec must re-fill the amount only if the form clears it; dataset REJECTED_SAVE_SCENARIOS states the amount is kept.' },
  { id: 'rec-empty-amount-then-amount', purpose: 'description typed, amount missing: adding the amount saves a single row', rejected: { description: 'QA-RecoverAmt', amount: '' }, completeWith: { description: 'QA-RecoverAmt', amount: '8' }, expectedRow: { description: 'QA-RecoverAmt', display: '-$8.00' }, rowsAdded: 1 },
];

export interface SeededCategoryFilterScenario {
  id: string;
  category: ExpenseCategory;
  /** Footer after selecting the category on the untouched seeded month (SEED.byCategory). */
  expectedCount: number;
  expectedTotal: string;
  /** Categories whose rows must not remain. */
  note?: string;
}

const seeded: Array<[ExpenseCategory, number, string]> = [
  ['Housing', 1, '$1,200.00'],
  ['Food', 2, '$16.00'],
  ['Transport', 2, '$10.00'],
  ['Entertainment', 2, '$20.00'],
  ['Health', 2, '$30.00'],
  ['Utilities', 2, '$60.00'],
  ['Shopping', 2, '$30.00'],
  ['Subscriptions', 2, '$16.00'],
];

/** One entry per category; counts/totals mirror SEED.byCategory in expensesSetup.ts. */
export const SEEDED_CATEGORY_FILTER_SCENARIOS: SeededCategoryFilterScenario[] = seeded.map(
  ([category, expectedCount, expectedTotal]) => ({
    id: `seedcat-${category.toLowerCase()}`,
    category,
    expectedCount,
    expectedTotal,
    note: expectedCount === 1 ? 'Singular footer text "1 transaction" is assumed (the PR #194 regex allows singular).' : undefined,
  }),
);

export interface LiteralSearchScenario {
  id: string;
  purpose: string;
  query: string;
  /** Seeded + FILTER_SEED rows: nothing contains these characters. */
  expectEmpty: true;
  note?: string;
}

/** Regex/wildcard characters must be treated literally; none occur in seeded or QA- rows. */
export const LITERAL_SEARCH_SCENARIOS: LiteralSearchScenario[] = [
  { id: 'lit-star', purpose: '"*" is not a wildcard', query: '*', expectEmpty: true },
  { id: 'lit-dot-star', purpose: '".*" is not a regex match-all', query: '.*', expectEmpty: true },
  { id: 'lit-open-bracket', purpose: 'unbalanced "[" must not throw or blank the page', query: '[', expectEmpty: true, note: 'Fails if the search is ever changed to build a RegExp from user input.' },
  { id: 'lit-open-paren', purpose: 'unbalanced "(" is plain text', query: '(', expectEmpty: true },
  { id: 'lit-percent', purpose: '"%" (SQL-style wildcard) is plain text', query: '%', expectEmpty: true },
  { id: 'lit-leading-space', purpose: 'leading space is not trimmed: " qa-alpha" matches nothing (characterization)', query: ' qa-alpha', expectEmpty: true, note: 'Mirrors srch-trailing-space; desired trimming policy is unconfirmed.' },
];

export interface FilteredTotalAfterAddScenario {
  id: string;
  purpose: string;
  /** Category filter and search applied after seeding with FILTER_SEED. */
  filter: { category: 'Food'; query: 'QA-' };
  /** Rows added while the filter is active (all Food, March 2026). */
  adds: ExpenseInput[];
  countBefore: number;
  totalBefore: string;
  countAfter: number;
  totalAfter: string;
}

/** FILTER_SEED Food rows: Alpha 10.00 + Gamma 99.99 = 109.99 (2 rows). */
export const FILTERED_TOTAL_AFTER_ADD_SCENARIO: FilteredTotalAfterAddScenario = {
  id: 'ftot-food-two-adds',
  purpose: 'footer count/total follow the filtered rows exactly after two adds under an active Food + QA- filter (float-safe)',
  filter: { category: 'Food', query: 'QA-' },
  adds: [
    { description: 'QA-FoodA', amount: '0.10', category: 'Food', date: '2026-03-15' },
    { description: 'QA-FoodB', amount: '0.20', category: 'Food', date: '2026-03-15' },
  ],
  countBefore: 2,
  totalBefore: '$109.99',
  countAfter: 4,
  totalAfter: '$110.29',
};
