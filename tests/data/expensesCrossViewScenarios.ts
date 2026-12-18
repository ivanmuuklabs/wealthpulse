/**
 * Datasets for Expenses behaviours NOT in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts, expensesStateInteractionScenarios.ts or
 * expensesFormSessionScenarios.ts: propagation of an added expense to the
 * Charts (dashboard) and Budgets tabs, loss of data on sign-out, an empty date,
 * literal (non-regex) search, whitespace-only search and footer pluralisation.
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading src/App.jsx (main):
 *  - transactions live in the app reducer, so DashboardTab and BudgetsTab read the
 *    same list as ExpensesTab and recompute for the selected month.
 *  - Dashboard: "Total Spent" = fmt(sum), "Net Savings" = fmt(6500 - sum),
 *    "Transactions" = number of rows in the selected month.
 *  - Budgets card shows `fmt(spent) of fmt(budget)` per category.
 *  - LOGOUT resets state with freshly generated transactions: added rows are lost.
 *  - handleAdd only checks `!fDesc || !fAmt`; an empty date input is accepted and
 *    the row has date "" so it matches no month (getMonthTransactions uses startsWith).
 *  - search is `includes` on lower-cased text (no regex), and is truthy for " ".
 *  - footer text is `N transaction(s)` (singular only when N === 1).
 *
 * Baseline figures (BASELINE from expensesScenarios.ts) assume Math.random is
 * stubbed to 0 as in tests/helpers/expensesSetup.ts. Without the stub, assert on
 * the DELTA caused by the added row, not on absolute values.
 * Unique "QA-" descriptions are used so rows can be found despite random seeds.
 */
import type { ExpenseInput } from './expensesScenarios';
import { BASELINE } from './expensesScenarios';
import { FILTER_SEED } from './expensesFilterSortScenarios';

export { BASELINE, FILTER_SEED };

export const MONTHLY_INCOME = 6500;

export interface CrossViewScenario {
  id: string;
  purpose: string;
  /** Month selected before opening Expenses (its default date follows it). */
  month: 'Jan' | 'Feb' | 'Mar';
  add: ExpenseInput & { category: string; date: string };
  /** Dashboard (Charts tab) values for `month` after the add, under the stubbed baseline. */
  dashboard: { totalSpent: string; netSavings: string; transactions: number };
  /** Budgets tab card for the added category after the add. */
  budgetCard: { category: string; spentOfBudget: string; percent: string };
}

export const CROSS_VIEW_SCENARIOS: CrossViewScenario[] = [
  {
    id: 'xview-food-mar',
    purpose: 'a Food expense in March raises Dashboard spend/transactions, lowers savings and fills the Food budget card',
    month: 'Mar',
    add: { description: 'QA-XViewFood', amount: '84.00', category: 'Food', date: '2026-03-15' },
    // 1382 + 84 = 1466 ; 6500 - 1466 = 5034 ; 15 + 1 rows
    dashboard: { totalSpent: '$1,466.00', netSavings: '$5,034.00', transactions: BASELINE.count + 1 },
    // seeded Food 16 + 84 = 100 of 600 => 17%
    budgetCard: { category: 'Food', spentOfBudget: '$100.00 of $600.00', percent: '17%' },
  },
  {
    id: 'xview-housing-mar',
    purpose: 'a large Housing expense moves the Housing budget card past 100% (over budget)',
    month: 'Mar',
    add: { description: 'QA-XViewRent', amount: '801.00', category: 'Housing', date: '2026-03-01' },
    // 1382 + 801 = 2183 ; 6500 - 2183 = 4317
    dashboard: { totalSpent: '$2,183.00', netSavings: '$4,317.00', transactions: BASELINE.count + 1 },
    // seeded Housing 1200 + 801 = 2001 of 2000 => 100% (rounded by toFixed(0))
    budgetCard: { category: 'Housing', spentOfBudget: '$2,001.00 of $2,000.00', percent: '100%' },
  },
];

export interface OtherMonthIsolationScenario {
  id: string;
  purpose: string;
  add: ExpenseInput & { category: string; date: string };
  /** The month the row is dated in; Dashboard totals of the OTHER months must not move. */
  datedIn: 'Feb';
  unchangedMonths: Array<'Jan' | 'Mar'>;
  /** Under the stubbed baseline every month starts at this total. */
  unchangedTotal: string;
}

export const OTHER_MONTH_ISOLATION_SCENARIO: OtherMonthIsolationScenario = {
  id: 'xview-feb-does-not-touch-mar',
  purpose: 'a February expense changes Feb Dashboard figures only; Jan and Mar totals stay at the baseline',
  add: { description: 'QA-XViewFeb', amount: '50.00', category: 'Shopping', date: '2026-02-10' },
  datedIn: 'Feb',
  unchangedMonths: ['Jan', 'Mar'],
  unchangedTotal: '$1,382.00',
};

export interface SessionResetScenario {
  id: string;
  purpose: string;
  add: ExpenseInput & { category: string; date: string };
  /** After Sign Out and demo login again, the row must be gone and the baseline restored. */
  afterRelogin: { rowPresent: false; transactions: number; total: string };
  note: string;
}

export const SESSION_RESET_SCENARIO: SessionResetScenario = {
  id: 'session-logout-discards-added-rows',
  purpose: 'LOGOUT regenerates the ledger: an added expense does not survive sign-out / sign-in',
  add: { description: 'QA-LostOnLogout', amount: '33.00', category: 'Food', date: '2026-03-15' },
  afterRelogin: { rowPresent: false, transactions: BASELINE.count, total: '$1,382.00' },
  note: 'Characterization (data is in-memory by design per the App.jsx header). Counts assume the Math.random stub is re-applied before re-login.',
};

export interface EmptyDateScenario {
  id: string;
  purpose: string;
  /** The date input is cleared before saving. */
  input: { description: string; amount: string; date: '' };
  postedToday: true;
  /** Visible in no month because its date text is empty. */
  visibleInAnyMonth: false;
  note: string;
}

export const EMPTY_DATE_SCENARIOS: EmptyDateScenario[] = [
  {
    id: 'date-cleared-before-save',
    purpose: 'clearing the date input is not validated: the form closes but the row is visible in no month',
    input: { description: 'QA-NoDate', amount: '15.00', date: '' },
    postedToday: true,
    visibleInAnyMonth: false,
    note: 'Gap: desired policy (reject or default the date) is unconfirmed. Unverified in-browser: depends on Playwright fill("") clearing a date input.',
  },
];

export interface LiteralSearchScenario {
  id: string;
  purpose: string;
  query: string;
  /** QA- rows from FILTER_SEED that must be visible / hidden. */
  expectVisible: string[];
  expectHidden: string[];
  /** Exact count only when the query cannot match seeded rows. */
  exactCount?: number;
  note?: string;
}

/** Based on FILTER_SEED. Search is a plain `includes`, so regex/wildcard characters are literal. */
export const LITERAL_SEARCH_SCENARIOS: LiteralSearchScenario[] = [
  { id: 'lit-regex-wildcard', purpose: '".*" is literal text, not a regex: it matches nothing', query: '.*', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0 },
  { id: 'lit-regex-class', purpose: '"QA-[AB]" is literal: it matches nothing', query: 'QA-[AB]', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0 },
  { id: 'lit-percent-sql', purpose: '"%" is literal, not a wildcard: it matches nothing', query: '%', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0, note: 'Seeded descriptions contain no "%" character (from the descs lists in App.jsx).' },
  { id: 'lit-leading-dash', purpose: 'a partial token "A-Al" matches inside the description (substring, not prefix)', query: 'A-Al', expectVisible: ['QA-Alpha'], expectHidden: ['QA-Beta', 'QA-Gamma'], exactCount: 1 },
];

export interface FooterCountScenario {
  id: string;
  purpose: string;
  query: string;
  expectedFooter: string;
}

/** Footer pluralisation: "1 transaction" (singular) vs "N transactions" / "0 transactions". */
export const FOOTER_COUNT_SCENARIOS: FooterCountScenario[] = [
  { id: 'footer-singular', purpose: 'exactly one match uses the singular form', query: 'QA-Alpha', expectedFooter: '1 transaction' },
  { id: 'footer-plural', purpose: 'several matches use the plural form', query: 'QA-', expectedFooter: '3 transactions' },
  { id: 'footer-zero', purpose: 'zero matches use the plural form', query: 'zzz-no-such-expense', expectedFooter: '0 transactions' },
];

export interface WhitespaceSearchScenario {
  id: string;
  purpose: string;
  /** Extra rows added to FILTER_SEED. */
  extra: ExpenseInput[];
  query: ' ';
  expectVisible: string[];
  expectHidden: string[];
  note: string;
}

/** A single space is a truthy search term and is not trimmed: only descriptions/categories/dates containing a space match. */
export const WHITESPACE_SEARCH_SCENARIO: WhitespaceSearchScenario = {
  id: 'srch-single-space',
  purpose: 'a single space filters to rows whose text contains a space; QA- rows without spaces disappear',
  extra: [{ description: 'QA-With Space', amount: '4.00', category: 'Food', date: '2026-03-09' }],
  query: ' ',
  expectVisible: ['QA-With Space'],
  expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'],
  note: 'Characterization; desired trimming policy is unconfirmed (see srch-trailing-space in expensesStateInteractionScenarios.ts). Category names and ISO dates contain no spaces.',
};
