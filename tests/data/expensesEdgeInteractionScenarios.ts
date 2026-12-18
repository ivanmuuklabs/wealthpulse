/**
 * Datasets for Expenses interactions NOT yet in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesStateInteractionScenarios.ts
 * (the latter is what PR #174 consumes).
 *
 * Data only: no spec consumes this file. Not executed. Expectations are derived
 * from the behaviour documented in the header of expensesStateInteractionScenarios.ts
 * (search = raw, untrimmed, case-insensitive "includes" on description, category
 * or date; filters are component state, not reset by month buttons; new rows are
 * always booked but shown only if they pass category, search and month).
 * Seeded rows are random, so assert visibility on unique "QA-" rows only.
 */
import type { ExpenseInput } from './expensesScenarios';

/** Search text is a literal substring, never a regex or wildcard. */
export interface LiteralSearchScenario {
  id: string;
  purpose: string;
  /** Row added (March, default filters) before searching. */
  add: ExpenseInput;
  query: string;
  expectVisible: string[];
  /** Unverified items are flagged in note. */
  note?: string;
}

export const LITERAL_SEARCH_SCENARIOS: LiteralSearchScenario[] = [
  { id: 'lit-regex-dot', purpose: '"." must not act as a regex wildcard', add: { description: 'QA-Dot.Test', amount: '3.00', category: 'Food', date: '2026-03-15' }, query: 'QA-Dot.Test', expectVisible: ['QA-Dot.Test'] },
  { id: 'lit-regex-no-wildcard', purpose: '"QA-D.t" must NOT match "QA-Dot.Test"', add: { description: 'QA-Dot.Test', amount: '3.00', category: 'Food', date: '2026-03-15' }, query: 'QA-D.t', expectVisible: [], note: 'Assert zero rows for the QA row only; seeded rows are random.' },
  { id: 'lit-parens', purpose: 'regex metacharacters in the query do not throw or blank the page', add: { description: 'QA-(Paren)[x]', amount: '4.00', category: 'Food', date: '2026-03-15' }, query: '(Paren)[x]', expectVisible: ['QA-(Paren)[x]'] },
  { id: 'lit-mixed-case', purpose: 'mixed-case query matches case-insensitively', add: { description: 'QA-CamelCase', amount: '6.00', category: 'Food', date: '2026-03-15' }, query: 'qa-CAMELcase', expectVisible: ['QA-CamelCase'] },
];

/** Two QA rows with identical amounts/dates: sort must keep both rows visible. */
export const TIE_SORT_SCENARIO = {
  id: 'tie-equal-amount',
  purpose: 'equal amounts under Amount sort: both rows remain, total counts both; relative order is NOT asserted',
  inputs: [
    { description: 'QA-TieOne', amount: '12.00', category: 'Food', date: '2026-03-08' },
    { description: 'QA-TieTwo', amount: '12.00', category: 'Food', date: '2026-03-08' },
  ] as ExpenseInput[],
  searchQuery: 'QA-Tie',
  expectedCount: 2,
  expectedTotal: 24,
  clicks: ['Amount', 'Amount'] as Array<'Date' | 'Category' | 'Amount'>,
};

/** Rows added in Jan/Feb while March is selected: March totals must not move. */
export const CROSS_MONTH_ISOLATION_SCENARIO = {
  id: 'iso-other-months-dont-touch-march',
  purpose: 'booking rows in Jan and Feb leaves the March search result for the QA- prefix empty',
  inputs: [
    { description: 'QA-JanRow', amount: '15.00', category: 'Health', date: '2026-01-20' },
    { description: 'QA-FebRow', amount: '25.00', category: 'Health', date: '2026-02-20' },
  ] as ExpenseInput[],
  searchQuery: 'QA-',
  marchExpectedCount: 0,
  janExpectedVisible: ['QA-JanRow'],
  janExpectedHidden: ['QA-FebRow'],
  febExpectedVisible: ['QA-FebRow'],
  febExpectedHidden: ['QA-JanRow'],
  janExpectedTotal: 15,
  febExpectedTotal: 25,
};

/** Category filter then search that matches by category text only. */
export const FILTER_SEARCH_CONFLICT_SCENARIO = {
  id: 'conflict-category-vs-search-text',
  purpose: 'Housing filter + search "Health" (a description) shows only rows whose text matches in Housing',
  add: { description: 'QA-Health', amount: '8.00', category: 'Food', date: '2026-03-15' } as ExpenseInput,
  filter: { category: 'Housing' as const, query: 'QA-Health' },
  expectHidden: ['QA-Health'],
  exactCount: 0,
  note: 'Category filter and search combine with AND; QA-Health is Food so Housing hides it.',
};

/** Add, then clear the search: row must stay booked and count rise by one. */
export const ADD_THEN_CLEAR_SEARCH_SCENARIO = {
  id: 'add-hidden-then-clear-search',
  purpose: 'a row hidden by search appears after clearing the search (it was booked, not dropped)',
  searchQuery: 'QA-NeverMatches',
  add: { description: 'QA-HiddenThenShown', amount: '9.99', category: 'Food', date: '2026-03-15' } as ExpenseInput,
  expectVisibleAfterClear: 'QA-HiddenThenShown',
  note: 'Count/total after clearing are not asserted: seeded rows are random.',
};
