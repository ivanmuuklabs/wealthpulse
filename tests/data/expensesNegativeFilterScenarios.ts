/**
 * Datasets for NEGATIVE Expenses search / category-filter scenarios, generated
 * after PR #98. Complements expensesFilterSortScenarios.ts (which holds the
 * positive search/filter data) and expensesScenarios.ts (add-form inputs).
 *
 * Data only: no spec consumes this file. Not executed. Expectations come from
 * the ExpensesTab markup in src/App.jsx (search input, category select, empty row
 * "No transactions found", footer "N transaction(s)" and "Total:" of filtered
 * rows) and from the behaviour asserted in PR #98 (search is a literal,
 * untrimmed, case-insensitive substring; category and search are ANDed).
 * Entries with a `note` rely on assumptions not verified by reading the filter code.
 *
 * Use with FILTER_SEED (QA-Alpha/Beta/Gamma; Food and Shopping only) added first.
 * Seeded rows are random, so queries all contain a token that cannot occur in them.
 */
import { FILTER_SEED } from './expensesFilterSortScenarios';
import type { ExpenseInput } from './expensesScenarios';

export { FILTER_SEED };

export interface NegativeSearchScenario {
  id: string;
  purpose: string;
  query: string;
  /** Empty state + "0 transactions" + $0.00 total expected. */
  expectEmpty: true;
  note?: string;
}

/** Queries that must match none of the FILTER_SEED rows. */
export const NEGATIVE_SEARCH_SCENARIOS: NegativeSearchScenario[] = [
  { id: 'neg-regex-dot-star', purpose: 'regex wildcard is literal', query: 'QA-.*', expectEmpty: true },
  { id: 'neg-regex-class', purpose: 'regex character class is literal', query: 'QA-[A-Z]', expectEmpty: true },
  { id: 'neg-regex-alternation', purpose: 'regex alternation is literal', query: 'QA-Alpha|QA-Beta', expectEmpty: true },
  { id: 'neg-regex-unbalanced', purpose: 'unbalanced regex metacharacter must not throw / crash the tab', query: 'QA-(', expectEmpty: true },
  { id: 'neg-sql-wildcard', purpose: 'SQL-style wildcard is literal', query: 'QA-%', expectEmpty: true },
  { id: 'neg-leading-space', purpose: 'leading space is not trimmed', query: ' QA-Alpha', expectEmpty: true },
  { id: 'neg-trailing-space', purpose: 'trailing space is not trimmed', query: 'QA-Alpha ', expectEmpty: true, note: 'Unverified: assumes the query is not trimmed on the right either.' },
  { id: 'neg-inner-space', purpose: 'extra inner space breaks the match', query: 'QA- Alpha', expectEmpty: true },
  { id: 'neg-partial-reordered', purpose: 'reversed token does not match', query: 'Alpha-QA', expectEmpty: true },
  { id: 'neg-wrong-date-format', purpose: 'date searched in a non-ISO format does not match the ISO date text', query: '03/20/2026', expectEmpty: true },
  { id: 'neg-markup', purpose: 'markup in the search box is treated as text', query: '<script>alert(1)</script>', expectEmpty: true },
  { id: 'neg-long-query', purpose: '300-character query returns the empty state without breaking layout', query: 'Q'.repeat(300), expectEmpty: true },
];

export interface NegativeCategoryScenario {
  id: string;
  purpose: string;
  category: 'Food' | 'Shopping' | 'Housing' | 'Health';
  query: string;
  /** Rows that must be absent. */
  expectHidden: string[];
  note?: string;
}

/** Category filter + search combinations that must produce the empty state (AND semantics). */
export const NEGATIVE_CATEGORY_SCENARIOS: NegativeCategoryScenario[] = [
  { id: 'negcat-housing-qa', purpose: 'category without QA- rows + unique token', category: 'Housing', query: 'QA-', expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'] },
  { id: 'negcat-health-qa', purpose: 'second category without QA- rows + unique token', category: 'Health', query: 'QA-', expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'] },
  { id: 'negcat-food-beta', purpose: 'Shopping row searched under Food', category: 'Food', query: 'QA-Beta', expectHidden: ['QA-Beta'] },
  { id: 'negcat-shopping-alpha', purpose: 'Food row searched under Shopping', category: 'Shopping', query: 'QA-Alpha', expectHidden: ['QA-Alpha'] },
  { id: 'negcat-shopping-gamma', purpose: 'Food row searched under Shopping (second row)', category: 'Shopping', query: 'QA-Gamma', expectHidden: ['QA-Gamma'] },
  { id: 'negcat-food-regex', purpose: 'regex literal still empty under a matching category', category: 'Food', query: 'QA-.*', expectHidden: ['QA-Alpha', 'QA-Gamma'] },
];

export interface InvalidAddScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** Row count and total must stay at the seeded baseline; form stays open. */
  expectRowAdded: false;
  expectDescriptionKept?: string;
}

/** Add-form submissions that handleAdd rejects (empty description or empty amount). */
export const INVALID_ADD_SCENARIOS: InvalidAddScenario[] = [
  { id: 'add-empty-desc', purpose: 'blank description is rejected, form stays open', input: { description: '', amount: '42.00', category: 'Food' }, expectRowAdded: false },
  { id: 'add-empty-amount', purpose: 'blank amount is rejected, typed description kept', input: { description: 'QA-NoAmount', amount: '', category: 'Food' }, expectRowAdded: false, expectDescriptionKept: 'QA-NoAmount' },
  { id: 'add-both-empty', purpose: 'both fields blank is rejected', input: { description: '', amount: '', category: 'Housing' }, expectRowAdded: false },
];
