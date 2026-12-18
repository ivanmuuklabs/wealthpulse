import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Additional Expenses datasets generated after PR #168. Data only: no spec
 * consumes this file yet. Complements expensesScenarios.ts,
 * expensesFilterScenarios.ts, expensesPeriodFilterScenarios.ts and
 * expensesSortScenarios.ts, none of which cover: add-form state handling,
 * an emptied date input, literal (non-regex) search text, tab-state lifetime,
 * or the effect of an added line on the Charts (dashboard) KPIs.
 *
 * Basis: ExpensesTab / DashboardTab / reducer in src/App.jsx (read on main) and
 * the seed documented in the existing datasets (Math.random stubbed to 0:
 * 15 lines / $1,382.00 per month, all dated the 1st). Not executed or
 * type-checked. Entries with a `note` flag assumed policy or unverified items.
 */

type Month = 'Jan' | 'Feb' | 'Mar';

/* ------------------------------------------------------------------ */
/* 1. Add-form state handling (state lives in ExpensesTab useState)    */
/* ------------------------------------------------------------------ */

export interface FormStateScenario {
  id: string;
  purpose: string;
  /** Values typed into the form (month view: Mar). */
  typed: ExpenseInput;
  /** Action performed after typing. */
  action: 'save-rejected' | 'save-ok' | 'toggle-close-reopen';
  expectedFormOpenAfter: boolean;
  /** Form field values expected when the form is next visible/inspected. */
  expectedDescription: string;
  expectedAmount: string;
  expectedCategory: ExpenseCategory;
  expectedDate: string;
  /** Ledger must change only on a successful save. */
  expectedCount: number;
  note?: string;
}

export const FORM_STATE_SCENARIOS: FormStateScenario[] = [
  {
    id: 'fs-rejected-keeps-values',
    purpose: 'a rejected save (empty description) leaves the form open with the typed amount intact',
    typed: { description: '', amount: '25', category: 'Shopping', date: '2026-03-20' },
    action: 'save-rejected', expectedFormOpenAfter: true,
    expectedDescription: '', expectedAmount: '25', expectedCategory: 'Shopping', expectedDate: '2026-03-20',
    expectedCount: BASELINE.count,
    note: 'handleAdd returns early before resetting any field. Existing REPEATED_REJECT_SCENARIOS only assert the ledger, not the form.',
  },
  {
    id: 'fs-ok-clears-text-keeps-cat-date',
    purpose: 'after a successful save the form closes, description/amount are cleared, category and date are retained',
    typed: { description: 'Kept cat', amount: '12.50', category: 'Transport', date: '2026-03-22' },
    action: 'save-ok', expectedFormOpenAfter: false,
    expectedDescription: '', expectedAmount: '', expectedCategory: 'Transport', expectedDate: '2026-03-22',
    expectedCount: BASELINE.count + 1,
    note: 'handleAdd resets only fDesc, fAmt and showForm. Re-open the form to inspect the retained category/date. Possible UX quirk; desired policy not confirmed.',
  },
  {
    id: 'fs-toggle-keeps-typed-values',
    purpose: 'closing and re-opening the form without saving keeps what was typed',
    typed: { description: 'Draft line', amount: '7', category: 'Health', date: '2026-03-05' },
    action: 'toggle-close-reopen', expectedFormOpenAfter: true,
    expectedDescription: 'Draft line', expectedAmount: '7', expectedCategory: 'Health', expectedDate: '2026-03-05',
    expectedCount: BASELINE.count,
    note: 'Form fields are tab-level state, not unmounted with the form card.',
  },
];

/** A fresh form (nothing typed) opens with category Food (useState("Food")). */
export const FORM_INITIAL_CATEGORY: ExpenseCategory = 'Food';

/* ------------------------------------------------------------------ */
/* 2. Empty date: date input cleared before saving                     */
/* ------------------------------------------------------------------ */

export interface EmptyDateScenario {
  id: string;
  purpose: string;
  input: ExpenseInput; // date intentionally ''
  /** handleAdd only checks description and amount, so the line is posted. */
  postedToday: boolean;
  /** Row count per month view after saving (the line has no month). */
  expectedCountByMonth: Record<Month, number>;
  expectedTotalByMonth: Record<Month, number>;
  note: string;
}

export const EMPTY_DATE_SCENARIOS: EmptyDateScenario[] = [
  {
    id: 'ed-cleared-date',
    purpose: 'date input cleared: the save is accepted but the line appears in no period',
    input: { description: 'No date', amount: '33', category: 'Food', date: '' },
    postedToday: true,
    expectedCountByMonth: { Jan: BASELINE.count, Feb: BASELINE.count, Mar: BASELINE.count },
    expectedTotalByMonth: { Jan: BASELINE.total, Feb: BASELINE.total, Mar: BASELINE.total },
    note: 'Gap: getMonthTransactions filters with startsWith("2026-MM"), so "" matches nothing. Desired policy (reject or default the date) is assumed, unconfirmed. Not executed.',
  },
];

/* ------------------------------------------------------------------ */
/* 3. Search text is matched literally (String.includes, not a regex)  */
/* ------------------------------------------------------------------ */

export interface LiteralSearchScenario {
  id: string;
  purpose: string;
  month: Month;
  added?: ExpenseInput;
  search: string;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

export const LITERAL_SEARCH_SCENARIOS: LiteralSearchScenario[] = [
  { id: 'ls-regex-wildcard', purpose: '".*" is literal text: no seeded line contains it', month: 'Mar', search: '.*', expectedRows: 0, expectedTotal: 0 },
  { id: 'ls-open-paren', purpose: 'an unbalanced "(" must not throw or blank the page; empty state shown', month: 'Mar', search: '(', expectedRows: 0, expectedTotal: 0 },
  {
    id: 'ls-dot-matches-literal-dot',
    purpose: '"." matches only the added line that contains a dot, not every row',
    month: 'Mar', added: { description: 'Invoice v1.2', amount: '10', category: 'Shopping', date: '2026-03-10' },
    search: '.', expectedRows: 1, expectedTotal: 10,
    note: 'Seeded descriptions, categories and dates contain no ".".',
  },
  {
    id: 'ls-leading-space-not-trimmed',
    purpose: 'a leading space is part of the query, so " netflix" finds nothing',
    month: 'Mar', search: ' netflix', expectedRows: 0, expectedTotal: 0,
    note: 'Characterization: query is not trimmed. Desired policy (trim) assumed, unconfirmed.',
  },
  {
    id: 'ls-date-text-other-month',
    purpose: 'a March date string searched in the Feb view returns nothing (search does not cross periods)',
    month: 'Feb', search: '2026-03', expectedRows: 0, expectedTotal: 0,
  },
];

/* ------------------------------------------------------------------ */
/* 4. Tab-state lifetime                                               */
/* ------------------------------------------------------------------ */

export interface TabStateScenario {
  id: string;
  purpose: string;
  /** Lines added in Mar through the form. */
  added: ExpenseInput[];
  /** Filter/search/sort set before leaving the tab. */
  category: ExpenseCategory | 'All';
  search: string;
  /** How the user leaves and returns. */
  leaveVia: 'other-tab' | 'sign-out-in';
  /** Controls after returning to Expenses. */
  expectedCategoryAfter: 'All';
  expectedSearchAfter: '';
  /** Ledger rows/total after returning (Mar view). */
  expectedCount: number;
  expectedTotal: number;
  note?: string;
}

const KEPT_LINE: ExpenseInput = { description: 'Keep me', amount: '40.00', category: 'Food', date: '2026-03-12' };

export const TAB_STATE_SCENARIOS: TabStateScenario[] = [
  {
    id: 'ts-other-tab-resets-controls-keeps-data',
    purpose: 'leaving Expenses for another tab and back resets search/category to defaults but keeps added lines (data is in the reducer)',
    added: [KEPT_LINE], category: 'Food', search: 'keep', leaveVia: 'other-tab',
    expectedCategoryAfter: 'All', expectedSearchAfter: '',
    expectedCount: BASELINE.count + 1, expectedTotal: BASELINE.total + 40,
    note: 'Search, category, sort and form are ExpensesTab useState: remounted on return. The selected month (reducer) is kept.',
  },
  {
    id: 'ts-sign-out-in-resets-data',
    purpose: 'Sign Out then Sign In discards added lines and restores the seeded ledger (LOGOUT regenerates transactions)',
    added: [KEPT_LINE], category: 'All', search: '', leaveVia: 'sign-out-in',
    expectedCategoryAfter: 'All', expectedSearchAfter: '',
    expectedCount: BASELINE.count, expectedTotal: BASELINE.total,
    note: 'Assumes the Math.random stub is still active after sign-out so the regenerated seed equals the baseline.',
  },
];

/* ------------------------------------------------------------------ */
/* 5. Effect of an added line on the Charts (dashboard) KPIs           */
/* ------------------------------------------------------------------ */

export interface DashboardImpactScenario {
  id: string;
  purpose: string;
  added: ExpenseInput;
  /** Month shown on the dashboard when asserting. */
  dashboardMonth: Month;
  expectedTotalSpent: number;
  /** "Net Savings" = 6500 (MONTHLY_INCOME) - total spent. */
  expectedNetSavings: number;
  expectedTransactions: number;
  /** Text of the Total Spent sub-line ("vs last month"), toFixed(1) percentage. */
  expectedSpentChangeText: string;
  note?: string;
}

const INCOME = 6500;

export const DASHBOARD_IMPACT_SCENARIOS: DashboardImpactScenario[] = [
  {
    id: 'di-mar-line-moves-mar-kpis',
    purpose: 'a $138.20 March line raises Mar Total Spent, lowers Net Savings, adds 1 transaction and shows +10.0% vs Feb',
    added: { description: 'Dash probe', amount: '138.20', category: 'Shopping', date: '2026-03-15' },
    dashboardMonth: 'Mar',
    expectedTotalSpent: BASELINE.total + 138.2,
    expectedNetSavings: INCOME - (BASELINE.total + 138.2),
    expectedTransactions: BASELINE.count + 1,
    expectedSpentChangeText: '↑ 10.0% vs last month',
    note: 'Compare money through Intl currency formatting ($1,520.20 / $4,979.80), not raw floats.',
  },
  {
    id: 'di-feb-line-leaves-mar-total-lowers-change',
    purpose: 'a $138.20 February line leaves Mar Total Spent unchanged but turns the Mar "vs last month" into a decrease',
    added: { description: 'Dash probe Feb', amount: '138.20', category: 'Shopping', date: '2026-02-15' },
    dashboardMonth: 'Mar',
    expectedTotalSpent: BASELINE.total,
    expectedNetSavings: INCOME - BASELINE.total,
    expectedTransactions: BASELINE.count,
    expectedSpentChangeText: '↓ 9.1% vs last month',
    note: '(1382 - 1520.2) / 1520.2 = -9.09%. Same line is visible in the Feb Expenses view only.',
  },
  {
    id: 'di-out-of-range-line-ignored',
    purpose: 'a line dated outside Jan-Mar 2026 changes no dashboard KPI',
    added: { description: 'Dash probe Apr', amount: '138.20', category: 'Shopping', date: '2026-04-01' },
    dashboardMonth: 'Mar',
    expectedTotalSpent: BASELINE.total,
    expectedNetSavings: INCOME - BASELINE.total,
    expectedTransactions: BASELINE.count,
    expectedSpentChangeText: '↑ 0.0% vs last month',
    note: 'Seeded months are identical, so the baseline change is 0.0%; the arrow for 0 is "↑" (spentChange >= 0).',
  },
];
