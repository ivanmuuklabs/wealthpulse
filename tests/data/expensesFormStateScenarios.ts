/**
 * Datasets for Expenses behaviour NOT covered by expensesScenarios.ts,
 * expensesFilterSortScenarios.ts, expensesNegativeFilterScenarios.ts or
 * expensesCrossFieldSearchScenarios.ts (generated after PR #181).
 *
 * Data only: no spec consumes this file. Not executed. Expectations derive from
 * reading ExpensesTab / fmt / reducer in src/App.jsx (main):
 *   - handleAdd clears only description + amount and closes the form; the typed
 *     date, the category, the search text and the category filter are kept
 *   - the form date is initialised ONCE (useState) from selectedMonth at mount,
 *     so switching month inside the tab does not change the form default
 *   - a new row is subject to the active search / category filter
 *   - each row renders `-{fmt(amount)}`, and fmt(-50) is "-$50.00", so a negative
 *     amount renders with a doubled minus; the footer total is fmt(sum of rows)
 *
 * Use with FILTER_SEED (QA-Alpha Food 03-05 $10.00, QA-Beta Shopping 03-20 $250.50,
 * QA-Gamma Food 03-12 $99.99). Seeded rows are random: assert on QA- rows, or on
 * count/total only when the search is the unique "QA-" token.
 */
import { FILTER_SEED } from './expensesFilterSortScenarios';
import type { ExpenseInput } from './expensesScenarios';

export { FILTER_SEED };

export interface FilteredAddScenario {
  id: string;
  purpose: string;
  /** Filters applied BEFORE the add (search is always the unique token "QA-"). */
  category: 'All' | 'Food' | 'Shopping';
  query: string;
  /** Count / total shown by the footer after FILTER_SEED + filters, before the add. */
  before: { count: number; total: number };
  add: ExpenseInput;
  /** Whether the new row is visible right after saving, with the filters still on. */
  visibleAfterAdd: boolean;
  after: { count: number; total: number };
}

/** Adding a row while filters are active: filters are not reset by handleAdd. */
export const FILTERED_ADD_SCENARIOS: FilteredAddScenario[] = [
  { id: 'fadd-other-category-hidden', purpose: 'Food row added under the Shopping filter is booked but hidden; footer unchanged', category: 'Shopping', query: 'QA-', before: { count: 1, total: 250.5 }, add: { description: 'QA-Delta', amount: '5.00', category: 'Food', date: '2026-03-15' }, visibleAfterAdd: false, after: { count: 1, total: 250.5 } },
  { id: 'fadd-same-category-visible', purpose: 'Shopping row added under the Shopping filter is shown and the footer moves by exactly its amount', category: 'Shopping', query: 'QA-', before: { count: 1, total: 250.5 }, add: { description: 'QA-Epsilon', amount: '4.50', category: 'Shopping', date: '2026-03-15' }, visibleAfterAdd: true, after: { count: 2, total: 255 } },
  { id: 'fadd-food-visible-total', purpose: 'Food row added under the Food filter: 109.99 + 5.25', category: 'Food', query: 'QA-', before: { count: 2, total: 109.99 }, add: { description: 'QA-Zeta', amount: '5.25', category: 'Food', date: '2026-03-15' }, visibleAfterAdd: true, after: { count: 3, total: 115.24 } },
  { id: 'fadd-search-mismatch-hidden', purpose: 'row whose description does not contain the active search text is hidden even though the category matches', category: 'All', query: 'QA-', before: { count: 3, total: 360.49 }, add: { description: 'Plain vendor', amount: '8.00', category: 'Food', date: '2026-03-15' }, visibleAfterAdd: false, after: { count: 3, total: 360.49 } },
];

export interface FormRetentionScenario {
  id: string;
  purpose: string;
  /** Submitted through the form. */
  first: ExpenseInput;
  /** Form values expected when the form is reopened after the save. */
  reopened: { date: string; category: string; description: ''; amount: '' };
  note?: string;
}

/** Fields kept / cleared after a successful save (handleAdd). */
export const FORM_RETENTION_SCENARIOS: FormRetentionScenario[] = [
  { id: 'form-keeps-date-category', purpose: 'after save, description and amount are cleared; date and category keep the last values', first: { description: 'QA-Retain1', amount: '1.00', category: 'Health', date: '2026-03-03' }, reopened: { date: '2026-03-03', category: 'Health', description: '', amount: '' }, note: 'Characterization of current behaviour; whether keeping date/category is intended is unconfirmed.' },
];

export interface StaleDefaultDateScenario {
  id: string;
  purpose: string;
  /** Month selected when the Expenses tab is opened (form default date = 2026-MM-15). */
  openedIn: 'Jan' | 'Feb' | 'Mar';
  /** Month selected inside the tab before opening the form. */
  switchedTo: 'Jan' | 'Feb' | 'Mar';
  expectedDefaultDate: string;
  add: ExpenseInput;
  visibleIn: 'Jan' | 'Feb' | 'Mar';
  hiddenIn: Array<'Jan' | 'Feb' | 'Mar'>;
  note: string;
}

/** The form default date is computed at mount only. */
export const STALE_DEFAULT_DATE_SCENARIOS: StaleDefaultDateScenario[] = [
  { id: 'stale-default-mar-to-jan', purpose: 'tab opened in Mar, switched to Jan: default date is still 2026-03-15, so a row saved without touching the date lands in Mar, not the visible Jan ledger', openedIn: 'Mar', switchedTo: 'Jan', expectedDefaultDate: '2026-03-15', add: { description: 'QA-StaleDefault', amount: '7.00' }, visibleIn: 'Mar', hiddenIn: ['Jan', 'Feb'], note: 'Characterization from the useState initializer; desired behaviour (default follows the selected month) is unconfirmed. Not verified in a browser. Contradicts the assumption in MONTH_ISOLATION_SCENARIOS that the default follows the selected month after the tab is open.' },
  { id: 'default-follows-month-on-open', purpose: 'month chosen BEFORE opening the tab (e.g. from Charts) sets the default date at mount', openedIn: 'Jan', switchedTo: 'Jan', expectedDefaultDate: '2026-01-15', add: { description: 'QA-OpenedInJan', amount: '7.00' }, visibleIn: 'Jan', hiddenIn: ['Feb', 'Mar'], note: 'Month selection lives in the reducer, so it persists across tabs; the tab remounts on each visit.' },
];

export interface NegativeAmountDisplayScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** Exact amount cell text for the row (rows render `-` + fmt(amount)). */
  expectedAmountCell: string;
  note?: string;
}

/** Display of amounts the form currently accepts (known validation gap, see inv-negative / inv-zero). */
export const NEGATIVE_AMOUNT_DISPLAY_SCENARIOS: NegativeAmountDisplayScenario[] = [
  { id: 'disp-negative', purpose: 'negative amount renders with a doubled minus', input: { description: 'QA-Neg50', amount: '-50', category: 'Food', date: '2026-03-15' }, expectedAmountCell: '--$50.00', note: 'Characterization; a validation fix would make this row unreachable.' },
  { id: 'disp-negative-cent', purpose: 'smallest negative amount', input: { description: 'QA-NegCent', amount: '-0.01', category: 'Food', date: '2026-03-15' }, expectedAmountCell: '--$0.01' },
  { id: 'disp-zero', purpose: 'zero amount renders as a minus zero dollars', input: { description: 'QA-Zero', amount: '0', category: 'Food', date: '2026-03-15' }, expectedAmountCell: '-$0.00' },
  { id: 'disp-positive-control', purpose: 'positive control row for the same set', input: { description: 'QA-Pos10', amount: '10', category: 'Food', date: '2026-03-15' }, expectedAmountCell: '-$10.00' },
];

/**
 * Totals and ordering with the four rows above added together and the search set to "QA-Neg|QA-Zero|QA-Pos"
 * is NOT possible (search is a literal), so use the unique token "QA-" on FILTER_SEED + these rows
 * and assert only the relative order of the four rows and the exact delta of the footer total.
 */
export const NEGATIVE_AMOUNT_TOTAL_SCENARIO = {
  id: 'neg-amount-total-delta',
  inputs: NEGATIVE_AMOUNT_DISPLAY_SCENARIOS.map((s) => s.input),
  /** -50 - 0.01 + 0 + 10: the footer total moves by exactly this amount (float-safe). */
  expectedTotalDelta: -40.01,
  /** Amount sort, ascending (second click): most negative first. */
  expectedAscOrder: ['QA-Neg50', 'QA-NegCent', 'QA-Zero', 'QA-Pos10'],
  note: 'With search "QA-" the footer total becomes 360.49 + (-40.01) = 320.48 and count 7 (FILTER_SEED + 4 rows). Characterization of current behaviour.',
};

export interface AmountNotationScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  expectedAmountCell: string;
  note: string;
}

/** Numeric notations accepted by <input type="number"> and parsed with parseFloat. */
export const AMOUNT_NOTATION_SCENARIOS: AmountNotationScenario[] = [
  { id: 'notation-exponent', purpose: 'exponent notation is parsed as 100', input: { description: 'QA-Exp', amount: '1e2', category: 'Food', date: '2026-03-15' }, expectedAmountCell: '-$100.00', note: 'Unverified: whether the browser accepts this fill value.' },
  { id: 'notation-leading-zeros', purpose: 'leading zeros are normalised', input: { description: 'QA-Zeros', amount: '007.50', category: 'Food', date: '2026-03-15' }, expectedAmountCell: '-$7.50', note: 'Unverified in a browser.' },
  { id: 'notation-no-leading-digit', purpose: 'amount without a leading digit', input: { description: 'QA-Dot', amount: '.5', category: 'Food', date: '2026-03-15' }, expectedAmountCell: '-$0.50', note: 'Unverified: whether the browser accepts this fill value.' },
];
