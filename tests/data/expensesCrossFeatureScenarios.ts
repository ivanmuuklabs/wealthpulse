/**
 * Datasets for critical Expenses scenarios not yet held in the other
 * tests/data files, generated after PR #173: positive search semantics
 * (partial date, category text, ordering), filters that stay active while a row
 * is posted, and month-scoped postings that must reconcile with Charts/Budgets.
 *
 * Data only: no spec consumes this file. Not executed. Baseline figures come from
 * expensesScenarios.ts (BASELINE: 15 rows, $1,382.00 per month). Expectations
 * rely on the behaviour documented in expensesFilterSortScenarios.ts (search is a
 * case-insensitive substring over description, category and date text; category and
 * search are ANDed; footer reflects filtered rows). Entries with a `note` are
 * assumptions not verified against the app code.
 *
 * Use FILTER_SEED (QA-Alpha/Beta/Gamma) added first where `seedFilter` is true.
 * Seeded rows are random, so only tokens prefixed "QA-" are asserted on.
 */
import { FILTER_SEED } from './expensesFilterSortScenarios';
import type { ExpenseInput } from './expensesScenarios';

export { FILTER_SEED };

export interface PositiveSearchScenario {
  id: string;
  purpose: string;
  query: string;
  /** FILTER_SEED rows that must remain visible; the rest must be hidden. */
  expectVisible: string[];
  expectHidden: string[];
  note?: string;
}

/** Search behaviours not covered by SEARCH_SCENARIOS (which has QA-, case, full date, no-match). */
export const POSITIVE_SEARCH_SCENARIOS: PositiveSearchScenario[] = [
  { id: 'pos-date-month-prefix', purpose: 'partial date text (year-month) matches all rows of that month', query: '2026-03-', expectVisible: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], expectHidden: [], note: 'Rows from other categories also match; assert only on the three QA- rows.' },
  { id: 'pos-date-day-fragment', purpose: 'day fragment of the ISO date matches only that row', query: '-12', expectVisible: ['QA-Gamma'], expectHidden: ['QA-Alpha', 'QA-Beta'], note: 'Seeded rows may also contain "-12"; assert on QA- rows only.' },
  { id: 'pos-category-text', purpose: 'category name typed in search matches rows of that category', query: 'shopping', expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'] },
  { id: 'pos-category-prefix-mixed-case', purpose: 'mixed-case partial category text matches', query: 'FoO', expectVisible: ['QA-Alpha', 'QA-Gamma'], expectHidden: ['QA-Beta'] },
  { id: 'pos-suffix-substring', purpose: 'match is a substring, not a prefix', query: 'lph', expectVisible: ['QA-Alpha'], expectHidden: ['QA-Beta', 'QA-Gamma'], note: 'Seeded descriptions containing "lph" are unlikely but not verified.' },
  { id: 'pos-single-char-token', purpose: 'one-character token narrows to rows containing it', query: 'QA-G', expectVisible: ['QA-Gamma'], expectHidden: ['QA-Alpha', 'QA-Beta'] },
];

export interface ActiveFilterPostingScenario {
  id: string;
  purpose: string;
  /** Filter set BEFORE posting. */
  category: 'Food' | 'Shopping';
  query: string;
  /** Row posted while the filter is active. */
  post: ExpenseInput;
  /** Must be visible after posting (matches the active filter) or hidden (does not). */
  expectVisibleAfter: boolean;
  /** Filtered count/total of QA- rows after posting (search token = query). */
  expectedCount: number;
  expectedTotal: number;
}

/** Posting while a category+search filter is active: footer must follow the filter, not the ledger. */
export const ACTIVE_FILTER_POSTING_SCENARIOS: ActiveFilterPostingScenario[] = [
  { id: 'act-food-match', purpose: 'new Food row matching the search appears and the filtered total grows', category: 'Food', query: 'QA-', post: { description: 'QA-Delta', amount: '5.25', category: 'Food', date: '2026-03-08' }, expectVisibleAfter: true, expectedCount: 3, expectedTotal: 115.24 },
  { id: 'act-food-other-category', purpose: 'new Shopping row stays hidden under Food filter; filtered total unchanged', category: 'Food', query: 'QA-', post: { description: 'QA-Epsilon', amount: '40.00', category: 'Shopping', date: '2026-03-08' }, expectVisibleAfter: false, expectedCount: 2, expectedTotal: 109.99 },
  { id: 'act-search-mismatch', purpose: 'new Food row not matching the search stays hidden', category: 'Food', query: 'QA-', post: { description: 'Zeta vendor', amount: '12.00', category: 'Food', date: '2026-03-08' }, expectVisibleAfter: false, expectedCount: 2, expectedTotal: 109.99 },
  { id: 'act-shopping-match', purpose: 'new Shopping row matching the search appears under Shopping', category: 'Shopping', query: 'QA-', post: { description: 'QA-Eta', amount: '0.50', category: 'Shopping', date: '2026-03-08' }, expectVisibleAfter: true, expectedCount: 2, expectedTotal: 251 },
];

export interface MonthReconciliationScenario {
  id: string;
  purpose: string;
  add: ExpenseInput;
  month: 'Jan' | 'Feb' | 'Mar';
  /** Total Spent on Charts/Budgets and Expenses footer for the month where the row is visible. */
  expectedTotalInMonth: number;
  expectedCountInMonth: number;
  /** Months whose total must stay at the $1,382.00 / 15-row baseline. */
  untouchedMonths: Array<'Jan' | 'Feb' | 'Mar'>;
  note?: string;
}

/** A row posted in one month must move only that month's ledger, Charts and Budgets figures. */
export const MONTH_RECONCILIATION_SCENARIOS: MonthReconciliationScenario[] = [
  { id: 'rec-jan-housing', purpose: 'January Housing row moves Jan only', add: { description: 'QA-JanRent', amount: '100.00', category: 'Housing', date: '2026-01-15' }, month: 'Jan', expectedTotalInMonth: 1482, expectedCountInMonth: 16, untouchedMonths: ['Feb', 'Mar'] },
  { id: 'rec-feb-health', purpose: 'February Health row moves Feb only', add: { description: 'QA-FebClinic', amount: '33.33', category: 'Health', date: '2026-02-14' }, month: 'Feb', expectedTotalInMonth: 1415.33, expectedCountInMonth: 16, untouchedMonths: ['Jan', 'Mar'] },
  { id: 'rec-mar-subscriptions', purpose: 'March Subscriptions row moves Mar only', add: { description: 'QA-MarStream', amount: '9.99', category: 'Subscriptions', date: '2026-03-31' }, month: 'Mar', expectedTotalInMonth: 1391.99, expectedCountInMonth: 16, untouchedMonths: ['Jan', 'Feb'] },
  { id: 'rec-out-of-range', purpose: 'row dated outside Jan-Mar appears in no month; every month stays at baseline', add: { description: 'QA-Outside', amount: '500.00', category: 'Shopping', date: '2026-04-01' }, month: 'Mar', expectedTotalInMonth: 1382, expectedCountInMonth: 15, untouchedMonths: ['Jan', 'Feb', 'Mar'], note: 'Characterization (PR #76): out-of-range lines are accepted but shown in no period. Whether Charts/Budgets also exclude them is unverified.' },
];

export interface MultiPostingTotalScenario {
  id: string;
  purpose: string;
  inputs: ExpenseInput[];
  expectedCount: number;
  expectedTotal: number;
}

/** Totals after several mixed postings; amounts chosen so naive float addition drifts. */
export const MULTI_POSTING_TOTAL_SCENARIOS: MultiPostingTotalScenario[] = [
  {
    id: 'multi-float-drift',
    purpose: 'three amounts whose float sum drifts (0.1+0.7+0.2 style) must still total exactly',
    inputs: [
      { description: 'QA-Drift1', amount: '0.70', category: 'Food', date: '2026-03-03' },
      { description: 'QA-Drift2', amount: '0.10', category: 'Food', date: '2026-03-03' },
      { description: 'QA-Drift3', amount: '0.20', category: 'Food', date: '2026-03-03' },
    ],
    expectedCount: 18,
    expectedTotal: 1383,
  },
  {
    id: 'multi-same-description-different-category',
    purpose: 'same description in two categories is booked twice and each category budget moves separately',
    inputs: [
      { description: 'QA-Shared', amount: '20.00', category: 'Food', date: '2026-03-04' },
      { description: 'QA-Shared', amount: '20.00', category: 'Health', date: '2026-03-04' },
    ],
    expectedCount: 17,
    expectedTotal: 1422,
  },
];
