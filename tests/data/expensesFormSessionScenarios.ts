/**
 * Datasets for Expenses behaviours NOT in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesStateInteractionScenarios.ts (PR #94):
 * form default-date lifecycle, form value retention, local-state reset on tab
 * change, sort/search kept after adding a row, and amount-input edge formats.
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading ExpensesTab / reducer in src/App.jsx (main):
 *  - fDate is initialised ONCE per ExpensesTab mount from selectedMonth
 *    (`2026-MM-15`). Clicking a month button while the tab is mounted does NOT
 *    update it, so a row added right after is dated in the OLD month.
 *  - handleAdd clears description + amount and closes the form; date and category
 *    keep their last values. With empty description or amount it returns early and
 *    the form stays open with the typed values.
 *  - search, category filter, sort and the form are component state: they are lost
 *    when another tab is opened (ExpensesTab unmounts). selectedMonth is app state
 *    and survives.
 *  - search/category/sort are not cleared by ADD_TRANSACTION.
 *  - search matches description, category or date text only, never the amount.
 *
 * Seeded rows are random: assert only on unique "QA-" rows.
 */
import type { ExpenseInput } from './expensesScenarios';
import { FILTER_SEED } from './expensesFilterSortScenarios';

export { FILTER_SEED };

export interface DefaultDateScenario {
  id: string;
  purpose: string;
  /** Month selected when the Expenses tab is first opened (mount). */
  monthAtMount: 'Jan' | 'Feb' | 'Mar';
  /** Month clicked AFTER the tab is mounted and BEFORE opening the form (omit = none). */
  monthSwitchedAfterMount?: 'Jan' | 'Feb' | 'Mar';
  /** Row saved WITHOUT touching the date field (date omitted on purpose). */
  add: { description: string; amount: string };
  /** Value expected in the date input when the form is opened. */
  expectedDefaultDate: string;
  /** Month where the saved row is visible. */
  visibleIn: 'Jan' | 'Feb' | 'Mar';
  hiddenIn: Array<'Jan' | 'Feb' | 'Mar'>;
  note?: string;
}

export const DEFAULT_DATE_SCENARIOS: DefaultDateScenario[] = [
  {
    id: 'date-default-at-mount-feb',
    purpose: 'month chosen BEFORE opening Expenses seeds the form date with that month (2026-02-15)',
    monthAtMount: 'Feb',
    add: { description: 'QA-DefaultFeb', amount: '12.00' },
    expectedDefaultDate: '2026-02-15',
    visibleIn: 'Feb',
    hiddenIn: ['Jan', 'Mar'],
    note: 'Select the month on another tab (month buttons also exist on Charts), then open Expenses.',
  },
  {
    id: 'date-default-stale-after-switch',
    purpose: 'month switched AFTER the tab mounted: form date stays 2026-03-15, so the row lands in March, not the visible Feb',
    monthAtMount: 'Mar',
    monthSwitchedAfterMount: 'Feb',
    add: { description: 'QA-StaleDate', amount: '12.00' },
    expectedDefaultDate: '2026-03-15',
    visibleIn: 'Mar',
    hiddenIn: ['Jan', 'Feb'],
    note: 'Characterization of current behaviour; a user may expect the row in Feb. Desired policy unconfirmed.',
  },
];

export interface FormRetentionScenario {
  id: string;
  purpose: string;
  add: ExpenseInput;
  /** Form state after a successful save and re-opening via "Add Expense". */
  afterSave: { formClosedImmediately: true; description: ''; amount: ''; date: string; category: string };
}

export const FORM_RETENTION_SCENARIO: FormRetentionScenario = {
  id: 'form-retains-date-category',
  purpose: 'after save the form closes and clears description/amount but keeps last date and category',
  add: { description: 'QA-Retain', amount: '8.00', category: 'Shopping', date: '2026-03-22' },
  afterSave: { formClosedImmediately: true, description: '', amount: '', date: '2026-03-22', category: 'Shopping' },
};

export interface RejectedSaveScenario {
  id: string;
  purpose: string;
  input: { description: string; amount: string };
  /** Rejected save must leave the form open with the typed values and add no row. */
  formStaysOpen: true;
  rowCountChange: 0;
}

export const REJECTED_SAVE_SCENARIOS: RejectedSaveScenario[] = [
  { id: 'rej-empty-desc-keeps-amount', purpose: 'empty description: form stays open, amount keeps 25', input: { description: '', amount: '25' }, formStaysOpen: true, rowCountChange: 0 },
  { id: 'rej-empty-amount-keeps-desc', purpose: 'empty amount: form stays open, description keeps its text', input: { description: 'QA-NoAmount', amount: '' }, formStaysOpen: true, rowCountChange: 0 },
];

export interface TabStateResetScenario {
  id: string;
  purpose: string;
  month: 'Feb';
  /** Applied on Expenses before leaving the tab. */
  applied: { search: string; category: 'Shopping'; sortClicks: Array<'Amount'> };
  /** Tab to visit and return from. */
  detour: 'Budgets';
  /** Expected on returning to Expenses. */
  afterReturn: { search: ''; category: 'All Categories'; month: 'Feb'; defaultOrder: 'Date desc' };
}

export const TAB_STATE_RESET_SCENARIO: TabStateResetScenario = {
  id: 'tab-leave-resets-local-state',
  purpose: 'search, category filter and sort are local state and reset after visiting another tab; selected month persists',
  month: 'Feb',
  applied: { search: 'QA-', category: 'Shopping', sortClicks: ['Amount'] },
  detour: 'Budgets',
  afterReturn: { search: '', category: 'All Categories', month: 'Feb', defaultOrder: 'Date desc' },
};

export interface SortAfterAddScenario {
  id: string;
  purpose: string;
  /** Header clicks applied before adding (start: Date desc). */
  clicks: Array<'Date' | 'Category' | 'Amount'>;
  /** Search kept active through the add. */
  search: 'QA-';
  add: ExpenseInput;
  /** Order of QA- rows (FILTER_SEED + added row) after the add. */
  expectedOrder: string[];
}

export const SORT_AFTER_ADD_SCENARIOS: SortAfterAddScenario[] = [
  { id: 'sortadd-amount-asc', purpose: 'new smallest amount lands first under Amount asc; search is not cleared by the add', clicks: ['Amount', 'Amount'], search: 'QA-', add: { description: 'QA-Tiny', amount: '1.00', category: 'Food', date: '2026-03-08' }, expectedOrder: ['QA-Tiny', 'QA-Alpha', 'QA-Gamma', 'QA-Beta'] },
  { id: 'sortadd-date-desc', purpose: 'new latest date lands first under default Date desc', clicks: [], search: 'QA-', add: { description: 'QA-Late', amount: '3.00', category: 'Food', date: '2026-03-28' }, expectedOrder: ['QA-Late', 'QA-Beta', 'QA-Gamma', 'QA-Alpha'] },
  { id: 'sortadd-amount-desc-largest', purpose: 'new largest amount lands first under Amount desc', clicks: ['Amount'], search: 'QA-', add: { description: 'QA-Huge', amount: '5000.00', category: 'Shopping', date: '2026-03-02' }, expectedOrder: ['QA-Huge', 'QA-Beta', 'QA-Gamma', 'QA-Alpha'] },
];

export interface SearchNegativeScenario {
  id: string;
  purpose: string;
  query: string;
  expectVisible: string[];
  expectHidden: string[];
  exactCount?: number;
  note?: string;
}

/** Based on FILTER_SEED. */
export const SEARCH_FIELD_SCOPE_SCENARIOS: SearchNegativeScenario[] = [
  { id: 'srch-amount-not-searchable', purpose: 'amount text is not searched: "250.50" matches nothing', query: '250.50', expectVisible: [], expectHidden: ['QA-Beta'], exactCount: 0, note: 'No seeded description/category/date contains this string.' },
  { id: 'srch-date-middle', purpose: 'date search is a substring match, not prefix-only: "03-20" finds 2026-03-20', query: '03-20', expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'], note: 'Seeded rows dated 2026-03-20 would also match; assert on QA rows only.' },
  { id: 'srch-dollar-sign', purpose: 'currency-formatted text is not searched: "$10.00" matches nothing', query: '$10.00', expectVisible: [], expectHidden: ['QA-Alpha'], exactCount: 0 },
];

export interface AmountFormatScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** Displayed ledger amount. */
  expectedDisplay: string;
  note?: string;
}

/** Number-input formats accepted by parseFloat; all characterization of current behaviour. */
export const AMOUNT_FORMAT_SCENARIOS: AmountFormatScenario[] = [
  { id: 'amtfmt-leading-dot', purpose: '".5" is parsed as 0.50', input: { description: 'QA-DotFive', amount: '.5', category: 'Food', date: '2026-03-15' }, expectedDisplay: '-$0.50' },
  { id: 'amtfmt-exponent', purpose: '"1e2" is accepted by the number input and parsed as 100', input: { description: 'QA-Exp', amount: '1e2', category: 'Food', date: '2026-03-15' }, expectedDisplay: '-$100.00', note: 'Unverified in-browser: depends on the number input accepting "e"; desired policy unconfirmed.' },
  { id: 'amtfmt-trailing-zeros', purpose: '"7.500" displays as 7.50', input: { description: 'QA-Zeros', amount: '7.500', category: 'Food', date: '2026-03-15' }, expectedDisplay: '-$7.50' },
];
