/**
 * Datasets for Expenses scenarios NOT covered by expensesScenarios.ts,
 * expensesFilterSortScenarios.ts, expensesStateEdgeScenarios.ts or
 * expensesFormAndViewStateScenarios.ts (generated after PR #188).
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading ExpensesTab / reducer / fmt in src/App.jsx (main):
 *  - handleAdd stores `parseFloat(fAmt)`; the amount input is type="number", so
 *    exponent notation ("1e2") is a legal value for the input and parses to 100
 *  - fmt = Intl.NumberFormat("en-US", USD); non-finite values render as "$∞"
 *    (Intl output; unverified in the target browser)
 *  - rows render `-{fmt(amount)}`; footer is "N transaction(s)" + "Total: {fmt(sum)}"
 *  - search = lowercase substring over description OR category OR date, untrimmed;
 *    category filter is applied first, then search
 *  - LOGOUT resets state to initialState with freshly generated transactions, so
 *    rows added during a session must not survive Sign Out + Sign In
 *  - ADD_TRANSACTION ids come from Date.now() (two saves in the same millisecond
 *    could share an id / React key) - listed as a risk, not as an expectation
 *
 * Seeded rows follow the Math.random()=0 stub of openExpensesSeeded (every month:
 * 15 rows, $1,382.00, all dated the 1st). All added descriptions use the "QA-"
 * prefix, which never occurs in seeded descriptions.
 */
import type { ExpenseInput } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/* ---------- 1. Numeric-input edge values (parseFloat on a type=number input) ---------- */

export interface NumericAmountScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** Text expected in the row's amount cell (March, default date). */
  expectedRowAmountText: string;
  /** Row posted? (description and amount both non-empty) */
  postedToday: boolean;
  note?: string;
}

export const NUMERIC_AMOUNT_SCENARIOS: NumericAmountScenario[] = [
  { id: 'num-exponent', purpose: 'exponent notation parses to 100', input: { description: 'QA-Exp2', amount: '1e2' }, expectedRowAmountText: '-$100.00', postedToday: true, note: 'Unverified: depends on Playwright fill() accepting "e" in a number input.' },
  { id: 'num-leading-zeros', purpose: 'leading zeros are ignored', input: { description: 'QA-Zeros', amount: '007.50' }, expectedRowAmountText: '-$7.50', postedToday: true },
  { id: 'num-bare-decimal', purpose: 'amount starting with a dot', input: { description: 'QA-Dot', amount: '.5' }, expectedRowAmountText: '-$0.50', postedToday: true },
  { id: 'num-tiny-exponent', purpose: 'value below one cent displays as zero dollars', input: { description: 'QA-Tiny', amount: '1e-7' }, expectedRowAmountText: '-$0.00', postedToday: true, note: 'Characterization: a posted row shows $0.00; likely should be rejected (assumed policy).' },
  { id: 'num-huge-exponent', purpose: 'very large finite value keeps full digits and grouping', input: { description: 'QA-Huge', amount: '1e21' }, expectedRowAmountText: '-$1,000,000,000,000,000,000,000.00', postedToday: true, note: 'Layout/overflow check in the footer total as well; not run.' },
  { id: 'num-overflow-infinity', purpose: 'overflowing exponent parses to Infinity and poisons the total', input: { description: 'QA-Inf', amount: '1e999' }, expectedRowAmountText: '-$∞', postedToday: true, note: 'Gap candidate: Infinity is accepted and makes the month footer total non-finite. Unverified whether the browser lets "1e999" through the number input.' },
];

/** Total after adding the overflow row in March (search "QA-Inf"). */
export const INFINITY_TOTAL_SCENARIO = {
  id: 'infinity-row-total',
  purpose: 'characterization: one Infinity row makes the filtered footer total non-finite',
  input: NUMERIC_AMOUNT_SCENARIOS[5].input,
  search: 'QA-Inf',
  expectedFooterCount: '1 transaction',
  expectedFooterTotalContains: '∞',
};

/* ---------- 2. Category filter + search combined ---------- */

export interface CombinedFilterScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  category: ExpenseInput['category'];
  query: string;
  expectVisible: string[];
  expectHidden: string[];
  /** Only set when no seeded row can match (query contains "QA-"). */
  exactCount: number;
  exactTotal: number;
}

const COMBINED_SEED: ExpenseInput[] = [
  { description: 'QA-Mix Food', amount: '12.50', category: 'Food', date: '2026-03-04' },
  { description: 'QA-Mix Transport', amount: '7.25', category: 'Transport', date: '2026-03-04' },
  { description: 'QA-Mix Food Late', amount: '30.00', category: 'Food', date: '2026-03-28' },
];

export const COMBINED_FILTER_SCENARIOS: CombinedFilterScenario[] = [
  {
    id: 'combo-category-and-query-intersect',
    purpose: 'category AND search both apply: only Food rows containing "QA-Mix" are listed',
    seed: COMBINED_SEED,
    category: 'Food',
    query: 'QA-Mix',
    expectVisible: ['QA-Mix Food', 'QA-Mix Food Late'],
    expectHidden: ['QA-Mix Transport'],
    exactCount: 2,
    exactTotal: 42.5,
  },
  {
    id: 'combo-category-and-date-query',
    purpose: 'search by day text inside a category filter narrows to one row',
    seed: COMBINED_SEED,
    category: 'Food',
    query: '2026-03-28',
    expectVisible: ['QA-Mix Food Late'],
    expectHidden: ['QA-Mix Food', 'QA-Mix Transport'],
    exactCount: 1,
    exactTotal: 30,
  },
  {
    id: 'combo-category-query-disjoint',
    purpose: 'a query that only matches another category leaves an empty state with 0 transactions / $0.00',
    seed: COMBINED_SEED,
    category: 'Food',
    query: 'QA-Mix Transport',
    expectVisible: [],
    expectHidden: ['QA-Mix Food', 'QA-Mix Food Late', 'QA-Mix Transport'],
    exactCount: 0,
    exactTotal: 0,
  },
  {
    id: 'combo-query-matches-category-name',
    purpose: 'query equal to another category name ("transport") with a Food filter still shows nothing',
    seed: COMBINED_SEED,
    category: 'Food',
    query: 'transport',
    expectVisible: [],
    expectHidden: ['QA-Mix Food', 'QA-Mix Food Late', 'QA-Mix Transport'],
    exactCount: 0,
    exactTotal: 0,
  },
];

/* ---------- 3. Search on date text fragments ---------- */

export interface DateFragmentSearchScenario {
  id: string;
  purpose: string;
  seed: ExpenseInput[];
  query: string;
  expectVisible: string[];
  expectHidden: string[];
}

export const DATE_FRAGMENT_SEARCH_SCENARIOS: DateFragmentSearchScenario[] = [
  {
    id: 'date-frag-day-suffix',
    purpose: 'a "-31" fragment matches the last day of the month only',
    seed: [
      { description: 'QA-Last', amount: '3.00', category: 'Food', date: '2026-03-31' },
      { description: 'QA-Mid', amount: '4.00', category: 'Food', date: '2026-03-13' },
    ],
    query: '-31',
    expectVisible: ['QA-Last'],
    expectHidden: ['QA-Mid'],
  },
  {
    id: 'date-frag-month-day-fragment',
    purpose: '"03-0" matches days 01-09 of March (seeded rows dated the 1st also match, so only QA rows are asserted)',
    seed: [
      { description: 'QA-Early', amount: '3.00', category: 'Food', date: '2026-03-09' },
      { description: 'QA-Late', amount: '4.00', category: 'Food', date: '2026-03-10' },
    ],
    query: '03-0',
    expectVisible: ['QA-Early'],
    expectHidden: ['QA-Late'],
  },
];

/* ---------- 4. Session reset: rows must not survive Sign Out ---------- */

export const LOGOUT_RESETS_ROWS_SCENARIO = {
  id: 'logout-discards-added-rows',
  purpose: 'LOGOUT rebuilds state from initialState, so rows added in the session are gone after signing in again',
  month: 'Mar' as Month,
  added: { description: 'QA-Session', amount: '21.00', category: 'Food', date: '2026-03-12' } as ExpenseInput,
  /** After Sign Out -> Sign In (demo user) -> Expenses */
  after: { rowCount: 0, search: 'QA-Session', transactionCount: '0 transactions' },
  note: 'Seeded rows are regenerated (stubbed Math.random=0 gives the same 15 rows). The stub is an init script and survives in-page logout. Not run.',
};

/* ---------- 5. Rapid consecutive saves ---------- */

/**
 * IDs come from Date.now(); two saves inside one millisecond could collide on the
 * React key. Playwright cannot guarantee same-ms clicks, so this is a stress dataset
 * (count/total must stay exact) rather than a proof of the risk.
 */
export const RAPID_SAVE_SCENARIO = {
  id: 'rapid-back-to-back-saves',
  purpose: 'five quick saves with distinct descriptions are all listed and summed exactly',
  inputs: Array.from({ length: 5 }, (_, i): ExpenseInput => ({
    description: `QA-Rapid ${i + 1}`,
    amount: '2.00',
    category: 'Food',
    date: '2026-03-20',
  })),
  search: 'QA-Rapid',
  expectedCount: 5,
  expectedTotal: 10,
};
