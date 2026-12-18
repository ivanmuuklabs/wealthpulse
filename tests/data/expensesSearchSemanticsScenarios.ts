import { BASELINE } from './expensesScenarios';

/**
 * Expenses search-semantics datasets generated after PR #171. Data only: no spec
 * consumes this file yet. Complements expensesScenarios.ts and
 * expensesFilterScenarios.ts; does not repeat the cases in
 * tests/expenses.input.negative.spec.ts ('.*', '2026-12', 'zzz-no-such-vendor').
 *
 * Derivation (not executed): with Math.random stubbed to 0 (tests/helpers/expensesSetup.ts)
 * generateTransactions() in src/App.jsx books every seeded line on day 1 of its
 * month ('2026-MM-01') and uses the FIRST description of each category:
 *   Housing 'Rent payment' (1 line), Food 'Whole Foods', Transport 'Gas station',
 *   Entertainment 'Movie tickets', Health 'Pharmacy', Utilities 'Electric bill',
 *   Shopping 'Amazon order', Subscriptions 'Netflix' (2 lines each, except Housing).
 * Search (ExpensesTab) is `q = search.toLowerCase()` and keeps a row when
 * description, category or date `includes(q)`; the search state lives in
 * ExpensesTab and is not reset by the month buttons.
 */

export type Month = 'Jan' | 'Feb' | 'Mar';

export interface SearchSemanticsScenario {
  id: string;
  purpose: string;
  /** Month selected before searching (default view is Mar). */
  month: Month;
  search: string;
  /** Rows expected on the seeded ledger. */
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

/** Regex metacharacters must be literal text: no seeded description/category/date contains them. */
export const REGEX_LITERAL_SCENARIOS: SearchSemanticsScenario[] = [
  { id: 'rx-dot', purpose: 'single dot is not "any character"', month: 'Mar', search: '.', expectedRows: 0, expectedTotal: 0 },
  { id: 'rx-char-class', purpose: 'character class is not interpreted', month: 'Mar', search: '[a-z]', expectedRows: 0, expectedTotal: 0 },
  { id: 'rx-unbalanced-paren', purpose: 'invalid regex must not throw or blank the page', month: 'Mar', search: '(', expectedRows: 0, expectedTotal: 0 },
  { id: 'rx-plus', purpose: 'quantifier is not interpreted', month: 'Mar', search: 'Rent+', expectedRows: 0, expectedTotal: 0, note: 'Literal "rent+" is not a substring of "Rent payment".' },
  { id: 'rx-anchor', purpose: 'anchor is not interpreted', month: 'Mar', search: '^Rent', expectedRows: 0, expectedTotal: 0 },
  { id: 'rx-alternation', purpose: 'alternation is not interpreted', month: 'Mar', search: 'Rent|Netflix', expectedRows: 0, expectedTotal: 0 },
  { id: 'rx-backslash', purpose: 'backslash escape is not interpreted', month: 'Mar', search: '\\d', expectedRows: 0, expectedTotal: 0 },
];

/** Date is searchable text ('2026-MM-DD'); seeded lines are all on day 01. */
export const DATE_SEARCH_SCENARIOS: SearchSemanticsScenario[] = [
  { id: 'dt-full-month-prefix', purpose: 'month prefix matches every line of the selected month', month: 'Mar', search: '2026-03', expectedRows: BASELINE.count, expectedTotal: BASELINE.total },
  { id: 'dt-exact-day-seeded', purpose: 'seeded day matches every line', month: 'Mar', search: '2026-03-01', expectedRows: BASELINE.count, expectedTotal: BASELINE.total },
  { id: 'dt-day-without-seed', purpose: 'a day with no seeded line (form default day) -> empty', month: 'Mar', search: '2026-03-15', expectedRows: 0, expectedTotal: 0 },
  { id: 'dt-month-day-fragment', purpose: 'partial date without year still matches', month: 'Mar', search: '03-01', expectedRows: BASELINE.count, expectedTotal: BASELINE.total },
  { id: 'dt-other-month-in-march', purpose: 'February date text under the March view -> empty', month: 'Mar', search: '2026-02', expectedRows: 0, expectedTotal: 0 },
  { id: 'dt-feb-prefix-in-feb', purpose: 'February prefix under the February view matches all lines', month: 'Feb', search: '2026-02', expectedRows: BASELINE.count, expectedTotal: BASELINE.total },
];

/** Case-insensitivity and literal whitespace handling. */
export const CASE_AND_WHITESPACE_SCENARIOS: SearchSemanticsScenario[] = [
  { id: 'cs-upper-description', purpose: 'upper-case query matches the description', month: 'Mar', search: 'RENT', expectedRows: 1, expectedTotal: BASELINE.seededByCategory.Housing },
  { id: 'cs-upper-vendor', purpose: 'upper-case vendor matches both Netflix lines', month: 'Mar', search: 'NETFLIX', expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Subscriptions },
  {
    id: 'ws-single-space',
    purpose: 'a lone space is literal (not trimmed): keeps only descriptions containing a space',
    month: 'Mar',
    search: ' ',
    // Housing 1 + Food 2 + Transport 2 + Entertainment 2 + Utilities 2 + Shopping 2 = 11 lines;
    // Pharmacy (Health) and Netflix (Subscriptions) have no space.
    expectedRows: 11,
    expectedTotal: 1200 + 16 + 10 + 20 + 60 + 30,
    note: 'Unverified policy: untrimmed search is current behaviour from the source, not a confirmed requirement.',
  },
];

/**
 * Search text persists when the period changes (search state is not reset by the month buttons).
 * `after` is the result expected once `switchTo` is selected with the search still applied.
 */
export interface SearchAcrossPeriodScenario {
  id: string;
  purpose: string;
  startMonth: Month;
  search: string;
  switchTo: Month;
  expectedRowsBefore: number;
  expectedRowsAfter: number;
  expectedTotalAfter: number;
}

export const SEARCH_ACROSS_PERIOD_SCENARIOS: SearchAcrossPeriodScenario[] = [
  { id: 'sp-vendor-persists', purpose: 'vendor hit in Mar keeps its hit in Feb with the same total', startMonth: 'Mar', search: 'netflix', switchTo: 'Feb', expectedRowsBefore: 2, expectedRowsAfter: 2, expectedTotalAfter: BASELINE.seededByCategory.Subscriptions },
  { id: 'sp-date-text-empties', purpose: 'March date text matches in Mar but nothing in Feb', startMonth: 'Mar', search: '2026-03', switchTo: 'Feb', expectedRowsBefore: BASELINE.count, expectedRowsAfter: 0, expectedTotalAfter: 0 },
  { id: 'sp-date-text-fills', purpose: 'February date text is empty in Mar and matches everything after switching to Feb', startMonth: 'Mar', search: '2026-02', switchTo: 'Feb', expectedRowsBefore: 0, expectedRowsAfter: BASELINE.count, expectedTotalAfter: BASELINE.total },
];

/**
 * Newly posted lines must be searchable by their own date text. Uses the same
 * ExpenseInput shape as expensesScenarios.ts (amount as string).
 */
export const POSTED_LINE_SEARCH_SCENARIOS = [
  {
    id: 'pl-date-fragment-finds-new-line',
    purpose: 'search by an unseeded date finds exactly the line posted on it',
    input: { description: 'Search probe', amount: '33.33', date: '2026-03-20' },
    search: '2026-03-20',
    expectedRows: 1,
    expectedTotal: 33.33,
  },
  {
    id: 'pl-description-case-insensitive',
    purpose: 'mixed-case description is found with a lower-case query',
    input: { description: 'Client LUNCH', amount: '45.00' },
    search: 'client lunch',
    expectedRows: 1,
    expectedTotal: 45,
  },
] as const;
