import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Additional Expenses datasets generated after PR #182. Data only: no spec
 * consumes this file yet. Complements expensesScenarios.ts,
 * expensesFilterScenarios.ts, expensesPeriodFilterScenarios.ts and
 * expensesSortScenarios.ts.
 *
 * Areas NOT covered by those files (checked by reading them):
 *  - search matching the DATE text (ExpensesTab filter uses `t.date.includes(q)`),
 *  - search case/whitespace handling,
 *  - how the number input value is parsed (`parseFloat(fAmt)`),
 *  - add-form state after a rejected / accepted save,
 *  - filter + add interplay (a saved line hidden by the active filter),
 *  - consistency of an added line with other views (Dashboard, Budgets) and
 *    reset on sign-out.
 *
 * Basis: ExpensesTab, reducer and DashboardTab in src/App.jsx (read on main) and
 * the seed documented in tests/helpers/expensesSetup.ts (Math.random stubbed to 0:
 * 15 lines per month, all dated the 1st; Subscriptions = 2 x Netflix 8.00).
 * NOT executed or type-checked. Entries with a `note` flag unverified behaviour.
 */

/* ───────── 1. Search matching the date text ───────── */

export interface DateSearchScenario {
  id: string;
  purpose: string;
  month: 'Jan' | 'Feb' | 'Mar';
  search: string;
  /** Lines added through the form before searching. */
  added?: ExpenseInput[];
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

export const DATE_SEARCH_SCENARIOS: DateSearchScenario[] = [
  { id: 'ds-full-date-seeded', purpose: 'full ISO date matches every seeded line (all dated the 1st)', month: 'Mar', search: '2026-03-01', expectedRows: BASELINE.count, expectedTotal: BASELINE.total },
  { id: 'ds-year-month-prefix', purpose: 'year-month prefix matches the whole month', month: 'Mar', search: '2026-03', expectedRows: BASELINE.count, expectedTotal: BASELINE.total },
  { id: 'ds-day-not-seeded', purpose: 'a day with no seeded lines yields the empty state', month: 'Mar', search: '2026-03-15', expectedRows: 0, expectedTotal: 0 },
  {
    id: 'ds-day-after-add',
    purpose: 'a saved line dated 03-15 is found by its date and only it',
    month: 'Mar', search: '2026-03-15',
    added: [{ description: 'Dated probe', amount: '12.34', category: 'Food', date: '2026-03-15' }],
    expectedRows: 1, expectedTotal: 12.34,
  },
  { id: 'ds-other-month-text', purpose: 'a February date typed in the March view matches nothing (month slice applies first)', month: 'Mar', search: '2026-02-01', expectedRows: 0, expectedTotal: 0 },
];

/* ───────── 2. Search text normalisation ───────── */

export interface SearchTextScenario {
  id: string;
  purpose: string;
  search: string;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

export const SEARCH_TEXT_SCENARIOS: SearchTextScenario[] = [
  { id: 'st-upper-case', purpose: 'search is case-insensitive', search: 'NETFLIX', expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Subscriptions },
  { id: 'st-mixed-case', purpose: 'mixed case still matches', search: 'nEtFlIx', expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Subscriptions },
  { id: 'st-partial', purpose: 'a substring of the description matches', search: 'etfli', expectedRows: 2, expectedTotal: BASELINE.seededByCategory.Subscriptions },
  { id: 'st-leading-space', purpose: 'query is not trimmed: a leading space does not match "Netflix"', search: ' netflix', expectedRows: 0, expectedTotal: 0, note: 'Derived from source (no trim on `search`); likely UX gap, desired policy unconfirmed.' },
  { id: 'st-trailing-space', purpose: 'trailing space: "netflix " is not a substring of "Netflix"', search: 'netflix ', expectedRows: 0, expectedTotal: 0, note: 'Same as st-leading-space.' },
  { id: 'st-regex-chars', purpose: 'regex metacharacters are treated as literal text (includes(), not RegExp)', search: '.*', expectedRows: 0, expectedTotal: 0 },
  { id: 'st-percent', purpose: 'a lone special character does not crash or match', search: '%', expectedRows: 0, expectedTotal: 0 },
];

/* ───────── 3. Number-input parsing ───────── */

export interface NumericInputScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** Amount shown in the ledger after save (currency-formatted by the test). */
  expectedAmount: number;
  note?: string;
}

/**
 * The amount field is <input type="number">; the value is stored with
 * parseFloat. Whether Playwright fill() accepts each string depends on the
 * browser's number-input sanitisation, so every entry is unverified.
 */
export const NUMERIC_INPUT_SCENARIOS: NumericInputScenario[] = [
  { id: 'num-leading-zeros', purpose: 'leading zeros are parsed as the plain number', input: { description: 'Leading zeros', amount: '007' }, expectedAmount: 7, note: 'Unverified in browser.' },
  { id: 'num-no-leading-digit', purpose: 'decimal without a leading digit', input: { description: 'Dot five', amount: '.5' }, expectedAmount: 0.5, note: 'Unverified in browser.' },
  { id: 'num-exponent', purpose: 'exponent notation accepted by type=number and parseFloat', input: { description: 'Exponent', amount: '1e2' }, expectedAmount: 100, note: 'Unverified: depends on number-input sanitisation.' },
  { id: 'num-trailing-zeros', purpose: 'trailing zeros do not change the value', input: { description: 'Trailing zeros', amount: '12.500' }, expectedAmount: 12.5 },
];

/* ───────── 4. Add-form state ───────── */

export interface FormStateScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** Whether the save is accepted (see handleAdd: `if (!fDesc || !fAmt) return;`). */
  accepted: boolean;
  /** Form panel visible after clicking Save. */
  formOpenAfterSave: boolean;
  /** Description / amount field values after clicking Save. */
  descriptionAfter: string;
  amountAfter: string;
  note?: string;
}

export const FORM_STATE_SCENARIOS: FormStateScenario[] = [
  { id: 'fst-accepted-closes-and-clears', purpose: 'accepted save closes the form and clears description/amount', input: { description: 'Form close probe', amount: '15' }, accepted: true, formOpenAfterSave: false, descriptionAfter: '', amountAfter: '' },
  { id: 'fst-empty-desc-keeps-form', purpose: 'rejected save (empty description) leaves the form open and keeps the typed amount', input: { description: '', amount: '25' }, accepted: false, formOpenAfterSave: true, descriptionAfter: '', amountAfter: '25' },
  { id: 'fst-empty-amount-keeps-form', purpose: 'rejected save (empty amount) leaves the form open and keeps the typed description', input: { description: 'Keep me', amount: '' }, accepted: false, formOpenAfterSave: true, descriptionAfter: 'Keep me', amountAfter: '' },
];

/** The selected category and date survive a save (only description/amount are reset). */
export const FORM_RETAINED_FIELDS_SCENARIO = {
  id: 'fst-category-date-retained',
  purpose: 'after an accepted save, reopening the form shows the same category and date as before',
  input: { description: 'Retention probe', amount: '5', category: 'Transport', date: '2026-03-20' } as ExpenseInput,
  expectedCategoryOnReopen: 'Transport' as ExpenseCategory,
  expectedDateOnReopen: '2026-03-20',
  note: 'Derived from handleAdd (resets fDesc, fAmt, showForm only). Not executed.',
};

/* ───────── 5. Filter + add interplay ───────── */

export interface FilterAddScenario {
  id: string;
  purpose: string;
  activeCategoryFilter: ExpenseCategory;
  added: ExpenseInput;
  /** Rows / total visible right after the save, with the filter still active. */
  expectedRowsWhileFiltered: number;
  expectedTotalWhileFiltered: number;
  /** Rows / total after switching the filter back to All Categories. */
  expectedRowsAll: number;
  expectedTotalAll: number;
}

export const FILTER_ADD_SCENARIOS: FilterAddScenario[] = [
  {
    id: 'fa-hidden-by-filter',
    purpose: 'a Housing line saved under a Food filter stays hidden, but is in the ledger once the filter is cleared',
    activeCategoryFilter: 'Food',
    added: { description: 'Hidden housing', amount: '75.00', category: 'Housing', date: '2026-03-10' },
    expectedRowsWhileFiltered: 2, expectedTotalWhileFiltered: BASELINE.seededByCategory.Food,
    expectedRowsAll: BASELINE.count + 1, expectedTotalAll: BASELINE.total + 75,
  },
  {
    id: 'fa-visible-in-filter',
    purpose: 'a Food line saved under the Food filter appears immediately and moves the footer total',
    activeCategoryFilter: 'Food',
    added: { description: 'Visible food', amount: '20.00', category: 'Food', date: '2026-03-10' },
    expectedRowsWhileFiltered: 3, expectedTotalWhileFiltered: BASELINE.seededByCategory.Food + 20,
    expectedRowsAll: BASELINE.count + 1, expectedTotalAll: BASELINE.total + 20,
  },
];

/* ───────── 6. Month isolation of an added line ───────── */

export const MONTH_ISOLATION_SCENARIO = {
  id: 'iso-mar-line-leaves-jan-feb',
  purpose: 'a line saved in March does not change the January or February ledgers',
  input: { description: 'March only', amount: '33.33', category: 'Shopping', date: '2026-03-12' } as ExpenseInput,
  expected: {
    Mar: { count: BASELINE.count + 1, total: BASELINE.total + 33.33 },
    Feb: { count: BASELINE.count, total: BASELINE.total },
    Jan: { count: BASELINE.count, total: BASELINE.total },
  },
};

/* ───────── 7. Cross-view consistency and reset ───────── */

export interface CrossViewScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** Dashboard "Transactions" KPI and "Total Spent" for the viewed month after the save. */
  expectedDashboardCount: number;
  expectedDashboardTotal: number;
  note?: string;
}

export const CROSS_VIEW_SCENARIOS: CrossViewScenario[] = [
  {
    id: 'cv-in-range-line-on-dashboard',
    purpose: 'a March line is counted by the Dashboard Transactions KPI and Total Spent',
    input: { description: 'Dashboard probe', amount: '100.00', category: 'Food', date: '2026-03-15' },
    expectedDashboardCount: BASELINE.count + 1, expectedDashboardTotal: BASELINE.total + 100,
  },
  {
    id: 'cv-out-of-range-line-ignored',
    purpose: 'an April line is accepted by the form but is not counted in any Dashboard month',
    input: { description: 'April probe', amount: '100.00', category: 'Food', date: '2026-04-01' },
    expectedDashboardCount: BASELINE.count, expectedDashboardTotal: BASELINE.total,
    note: 'Consistent with PERIOD_SCENARIOS per-after-range (postedToday, visibleIn null).',
  },
];

export const SIGN_OUT_RESET_SCENARIO = {
  id: 'reset-after-sign-out',
  purpose: 'an added line disappears after Sign Out and a new sign-in (LOGOUT regenerates the seed)',
  input: { description: 'Session probe', amount: '42.00', category: 'Health', date: '2026-03-18' } as ExpenseInput,
  expectedCountAfterRelogin: BASELINE.count,
  expectedTotalAfterRelogin: BASELINE.total,
  note: 'Relies on Math.random remaining stubbed to 0 after re-login; confirm in expensesSetup.ts before consuming.',
};
