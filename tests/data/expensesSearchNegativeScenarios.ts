/**
 * Negative-search datasets for the Expenses tab, generated after PR #134
 * (negative specs from PR #103). Data only: no spec consumes it yet.
 *
 * Complements tests/data/expensesSearchSortScenarios.ts and expensesScenarios.ts;
 * it does NOT repeat the cases already in tests/expenses.search.sort.negative.spec.ts
 * ("a.b" vs "a+b", "rent|netflix", Jan line on Mar, Food + "zeta", empty description).
 *
 * Basis (documented in the existing datasets, app source NOT re-read this run):
 * search is `description | category | date` .includes(q.toLowerCase()), a plain
 * substring match applied on top of the selected month and category.
 * Seeded baseline: 15 lines / $1,382.00 per month; "Rent" = 1 line $1,200.00.
 * NOT executed: expectations are derived, verify in CI.
 */

import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

export interface NegativeSearchScenario {
  id: string;
  purpose: string;
  /** Lines to add first (default date 2026-03-15 unless set). */
  seed?: ExpenseInput[];
  /** Month to select before searching (default Mar). */
  month?: 'Jan' | 'Feb' | 'Mar';
  category?: ExpenseCategory;
  query: string;
  /** All entries must show the empty state, 0 rows and a $0.00 total. */
  expectedRows: 0;
  expectedTotal: 0;
  /** Which regression would make this scenario fail. */
  regression: string;
  note?: string;
}

/** Queries that must match nothing because search is literal substring only. */
export const NEGATIVE_SEARCH_SCENARIOS: NegativeSearchScenario[] = [
  {
    id: 'nsrch-regex-anchors',
    purpose: '"^rent$" is literal text, not anchors',
    query: '^rent$',
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'query interpreted as RegExp (anchors would match "Rent")',
  },
  {
    id: 'nsrch-regex-char-class',
    purpose: '"[a-z]+" is literal text, not a character class',
    query: '[a-z]+',
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'query interpreted as RegExp (would match every line)',
  },
  {
    id: 'nsrch-regex-optional',
    purpose: '"rents?" is literal; the "?" quantifier must not make "s" optional',
    query: 'rents?',
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'query interpreted as RegExp (would match "Rent")',
  },
  {
    id: 'nsrch-sql-like-wildcards',
    purpose: 'SQL/glob wildcards "%" and "_" are not wildcards',
    query: 're%t',
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'wildcard semantics introduced (would match "Rent")',
  },
  {
    id: 'nsrch-injection-string',
    purpose: 'quote/SQL-like input is treated as text and does not break the table',
    query: "' OR 1=1 --",
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'query mishandled/evaluated; rows would be returned or the page would error',
  },
  {
    id: 'nsrch-html-query',
    purpose: 'markup in the query is not rendered or executed',
    query: '<script>alert(1)</script>',
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'query injected into the DOM unescaped',
  },
  {
    id: 'nsrch-amount-not-searchable',
    purpose: 'amount value is not a searched field (description | category | date only)',
    query: '1200.00',
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'amount added to the searched fields (would match the Rent line)',
    note: 'Assumes no seeded description/category/date contains "1200.00"; derived from the documented searched fields.',
  },
  {
    id: 'nsrch-date-other-format',
    purpose: 'dates are searched as ISO text; a locale format does not match',
    query: '03/15/2026',
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'date search starts normalising/parsing formats',
    note: 'Assumes dates are stored as ISO strings (as used by ExpenseInput.date).',
  },
  {
    id: 'nsrch-padded-query-no-trim',
    purpose: 'query with a trailing space does not match "Rent" (query is not trimmed)',
    query: 'rent ',
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'query trimmed before matching (would match "Rent")',
    note: 'Unverified: relies on the documented "not trimmed in source" note and on no seeded text containing "rent ". Characterize before asserting.',
  },
  {
    id: 'nsrch-long-no-match',
    purpose: '500-character query returns the empty state without breaking layout',
    query: 'q'.repeat(500),
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'long query crashes the filter or leaves stale rows',
  },
  {
    id: 'nsrch-feb-line-on-jan',
    purpose: 'Feb-only line is not found while Jan is selected',
    seed: [{ description: 'Feb only secret', amount: '35', date: '2026-02-10', category: 'Food' }],
    month: 'Jan',
    query: 'Feb only secret',
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'search ignores the selected period',
  },
  {
    id: 'nsrch-out-of-range-line',
    purpose: 'a line dated outside Jan-Mar 2026 is never found, in any month',
    seed: [{ description: 'Dec 2025 secret', amount: '12', date: '2025-12-31' }],
    month: 'Mar',
    query: 'Dec 2025 secret',
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'out-of-range lines leak into a period view',
    note: 'Matches the characterization in expensesScenarios.ts (per-before-range).',
  },
  {
    id: 'nsrch-category-name-other-filter',
    purpose: 'category-name query under a different category filter is empty',
    category: 'Food',
    query: 'housing',
    expectedRows: 0,
    expectedTotal: 0,
    regression: 'category filter dropped when search is active (AND becomes OR)',
    note: 'Food-filtered lines are not expected to contain "housing" in description/category/date.',
  },
];
