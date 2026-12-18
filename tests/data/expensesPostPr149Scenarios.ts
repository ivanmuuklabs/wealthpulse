import { BASELINE, ExpenseInput } from './expensesScenarios';

/**
 * Additional Expenses datasets generated after PR #149 (negative isolation
 * tests). Data only: no spec consumes this file yet. Complements
 * expensesScenarios.ts, expensesFilterScenarios.ts and
 * expensesSortReconcileScenarios.ts.
 *
 * Seeded figures assume tests/helpers/expensesSetup.ts (Math.random stubbed to 0):
 * 15 lines / $1,382.00 per month (BASELINE). Not executed or type-checked.
 * Entries with `verified: false` depend on app behaviour that no existing spec
 * or dataset confirms; do not assert them as fact before checking the app.
 */

type Month = 'Jan' | 'Feb' | 'Mar';

/**
 * Postings dated outside Jan-Mar 2026. PR #149 only covers 2026-04-01; these
 * add the other boundaries. Expectation: every seeded month stays at baseline
 * and the posting is listed in none of them.
 */
export interface OutOfRangeIsolationScenario {
  id: string;
  purpose: string;
  posting: ExpenseInput & { date: string };
  /** Expected rows / footer total in each month after the posting. */
  expectedPerMonth: { count: number; total: number };
  verified: boolean;
  note?: string;
}

export const OUT_OF_RANGE_ISOLATION_SCENARIOS: OutOfRangeIsolationScenario[] = [
  {
    id: 'oor-dec-31-2025',
    purpose: 'day before the first seeded month must not leak into January',
    posting: { description: 'Dec 31 isolation', amount: '100', date: '2025-12-31' },
    expectedPerMonth: { count: BASELINE.count, total: BASELINE.total },
    verified: false,
    note: 'Existing per-before-range characterizes this date as visible in no period; not asserted by a spec.',
  },
  {
    id: 'oor-leap-day-2028',
    purpose: 'leap-day date in a later year must not appear in any seeded month',
    posting: { description: 'Leap day 2028', amount: '100', date: '2028-02-29' },
    expectedPerMonth: { count: BASELINE.count, total: BASELINE.total },
    verified: false,
    note: 'Unverified: depends on whether the period filter compares the year as well as the month.',
  },
  {
    id: 'oor-same-month-prior-year',
    purpose: 'March of the prior year must not mix into March 2026',
    posting: { description: 'Mar 2025 isolation', amount: '100', date: '2025-03-31' },
    expectedPerMonth: { count: BASELINE.count, total: BASELINE.total },
    verified: false,
    note: 'Same open question as per-prior-year-same-month (cross-year filtering).',
  },
];

/** Combined sort + extreme amounts: two postings in the default (March) period. */
export interface SortExtremesScenario {
  id: string;
  purpose: string;
  postings: ExpenseInput[];
  /** Amount header clicks and the expected first/last Amount cell text after them. */
  steps: { clicks: number; expectedFirst: string; expectedLast: string }[];
  expectedCount: number;
  expectedTotal: number;
}

export const SORT_EXTREMES_SCENARIOS: SortExtremesScenario[] = [
  {
    id: 'sortx-huge-and-min-cent',
    purpose: 'largest and smallest possible postings sit at opposite ends and swap on the second click',
    postings: [
      { description: 'Huge invoice', amount: '9999999.99' },
      { description: 'Min cent', amount: '0.01' },
    ],
    steps: [
      { clicks: 1, expectedFirst: '-$9,999,999.99', expectedLast: '-$0.01' },
      { clicks: 1, expectedFirst: '-$0.01', expectedLast: '-$9,999,999.99' },
    ],
    expectedCount: BASELINE.count + 2,
    expectedTotal: BASELINE.total + 9999999.99 + 0.01,
  },
];

/** A rejected save followed by a valid one: only the valid one may be booked. */
export interface RejectThenValidScenario {
  id: string;
  purpose: string;
  rejected: ExpenseInput;
  valid: ExpenseInput;
  expectedCount: number;
  expectedTotal: number;
}

export const REJECT_THEN_VALID_SCENARIOS: RejectThenValidScenario[] = [
  {
    id: 'rtv-empty-desc-then-valid',
    purpose: 'a rejected empty-description save leaves no residue; the next valid save books exactly once',
    rejected: { description: '', amount: '25' },
    valid: { description: 'Valid after reject', amount: '40' },
    expectedCount: BASELINE.count + 1,
    expectedTotal: BASELINE.total + 40,
  },
  {
    id: 'rtv-empty-amount-then-valid',
    purpose: 'a rejected empty-amount save leaves no residue; the next valid save books exactly once',
    rejected: { description: 'No amount', amount: '' },
    valid: { description: 'Valid after reject', amount: '40' },
    expectedCount: BASELINE.count + 1,
    expectedTotal: BASELINE.total + 40,
  },
];

/** Postings in two months at once: the untouched month must stay at baseline. */
export interface MultiMonthIsolationScenario {
  id: string;
  purpose: string;
  postings: (ExpenseInput & { date: string; month: Month })[];
  expected: Record<Month, { count: number; total: number }>;
}

export const MULTI_MONTH_ISOLATION_SCENARIOS: MultiMonthIsolationScenario[] = [
  {
    id: 'mm-jan-feb-not-mar',
    purpose: 'postings in January and February change only those months; March stays at baseline',
    postings: [
      { description: 'Multi Jan', amount: '10', date: '2026-01-31', month: 'Jan' },
      { description: 'Multi Feb', amount: '20', date: '2026-02-28', month: 'Feb' },
    ],
    expected: {
      Jan: { count: BASELINE.count + 1, total: BASELINE.total + 10 },
      Feb: { count: BASELINE.count + 1, total: BASELINE.total + 20 },
      Mar: { count: BASELINE.count, total: BASELINE.total },
    },
  },
];

/** Search on a freshly posted line (seeded searches live in expensesFilterScenarios.ts). */
export interface SearchPostedLineScenario {
  id: string;
  purpose: string;
  posting: ExpenseInput;
  search: string;
  expectedRows: number;
  expectedTotal: number;
  verified: boolean;
  note?: string;
}

export const SEARCH_POSTED_LINE_SCENARIOS: SearchPostedLineScenario[] = [
  {
    id: 'sp-unique-token',
    purpose: 'a unique token finds exactly the new line',
    posting: { description: 'Zebra Quarry LLC', amount: '75' },
    search: 'zebra quarry',
    expectedRows: 1,
    expectedTotal: 75,
    verified: false,
    note: 'Case-insensitive description search is asserted for seeded lines only ("netflix").',
  },
  {
    id: 'sp-regex-chars',
    purpose: 'regex metacharacters are matched literally, not interpreted',
    posting: { description: 'Fee (A+B) [x]', amount: '15' },
    search: '(a+b)',
    expectedRows: 1,
    expectedTotal: 15,
    verified: false,
    note: 'Unverified: assumes substring matching; a regex-based search would throw or mis-match.',
  },
  {
    id: 'sp-regex-no-wildcard',
    purpose: 'a lone dot must not behave as a wildcard (seeded ledger has lines without a dot)',
    posting: { description: 'Dotted v1.2', amount: '5' },
    search: '1.2',
    expectedRows: 1,
    expectedTotal: 5,
    verified: false,
    note: 'Search also matches the date field (e.g. 2026-03-01); confirm "1.2" matches no seeded date before asserting.',
  },
];
