/**
 * Datasets for Expenses scenarios NOT in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesSearchEdgeScenarios.ts:
 *  1. rendered amount text (currency formatting of the table cell),
 *  2. add-form state behaviour (default date after a month switch, fields kept after save,
 *     saving a row hidden by an active filter),
 *  3. search scope (amount text and other-month dates are NOT searched; partial category
 *     text and non-ASCII case folding are),
 *  4. category sort and sort persistence.
 *
 * Data only: no spec consumes this file. Not executed. Expectations are derived from
 * reading ExpensesTab in src/App.jsx (main):
 *  - cell text is `-${fmt(amount)}` with fmt = Intl.NumberFormat('en-US', USD), so a negative
 *    amount renders "--$50.00" (characterization of current behaviour, not desired policy).
 *  - the amount input is type="number": "1e3" and ".5" are accepted by the browser; handleAdd
 *    stores parseFloat(value).
 *  - fDate is useState initialised ONCE with the month selected when ExpensesTab mounted;
 *    switching month inside the tab does not update it (unverified in a browser).
 *  - handleAdd clears description/amount and closes the form; category and date state are kept.
 *  - search matches description, category or date text only (never the amount); rows are
 *    already scoped to the selected month before searching.
 *  - sort uses toggleSort: first click on a new column = desc; category uses localeCompare.
 *
 * Seeded rows are random: assert on the "QA-" rows only, and use exact count/total only when
 * the query cannot match seeded rows.
 */
import type { ExpenseInput } from './expensesScenarios';

/** 1. Rendered amount text. Added in March (default form date 2026-03-15). */
export interface AmountDisplayScenario {
  id: string;
  input: ExpenseInput;
  /** Exact text of the Amount cell for the added row. */
  expectedCell: string;
  note?: string;
}

export const AMOUNT_DISPLAY_SCENARIOS: AmountDisplayScenario[] = [
  { id: 'disp-min-cent', input: { description: 'QA-Disp Cent', amount: '0.01' }, expectedCell: '-$0.01' },
  { id: 'disp-thousands', input: { description: 'QA-Disp Thousand', amount: '1234.56' }, expectedCell: '-$1,234.56' },
  { id: 'disp-whole', input: { description: 'QA-Disp Whole', amount: '250' }, expectedCell: '-$250.00' },
  { id: 'disp-large', input: { description: 'QA-Disp Large', amount: '9999999.99' }, expectedCell: '-$9,999,999.99' },
  { id: 'disp-leading-dot', input: { description: 'QA-Disp Dot', amount: '.5' }, expectedCell: '-$0.50', note: 'Unverified: browser accepts ".5" in type=number.' },
  { id: 'disp-exponent', input: { description: 'QA-Disp Exp', amount: '1e3' }, expectedCell: '-$1,000.00', note: 'Unverified: type=number accepts exponent notation; parseFloat("1e3") = 1000.' },
  { id: 'disp-zero', input: { description: 'QA-Disp Zero', amount: '0' }, expectedCell: '-$0.00', note: 'Characterization: zero is posted today (known gap).' },
  { id: 'disp-negative', input: { description: 'QA-Disp Neg', amount: '-50' }, expectedCell: '--$50.00', note: 'Characterization: double minus because the cell prefixes "-" to fmt(-50). Desired policy (reject) unconfirmed.' },
];

/** 2. Add-form state. */
export interface FormStateScenario {
  id: string;
  purpose: string;
  /** Month selected when the Expenses tab is first opened (default Mar). */
  openedIn: 'Mar';
  /** Month switched to before clicking "Add Expense". */
  switchTo?: 'Jan' | 'Feb';
  /** Value expected in the date input when the form opens. */
  expectedFormDate?: string;
  /** Row typed into the form (date left at the form default unless set). */
  add: ExpenseInput;
  /** Category filter active before saving. */
  activeCategoryFilter?: 'Food' | 'Shopping';
  expectVisibleAfterSave: boolean;
  /** Month in which the row is checked right after save. */
  checkIn: 'Jan' | 'Feb' | 'Mar';
  note: string;
}

export const FORM_STATE_SCENARIOS: FormStateScenario[] = [
  {
    id: 'form-default-date-stale-after-month-switch',
    purpose: 'default date stays in the mount month: a row saved after switching to Feb with the default date is NOT shown in Feb',
    openedIn: 'Mar',
    switchTo: 'Feb',
    expectedFormDate: '2026-03-15',
    add: { description: 'QA-Stale Date', amount: '8.00', category: 'Food' },
    expectVisibleAfterSave: false,
    checkIn: 'Feb',
    note: 'Possible defect: the form default is not tied to the selected month. Unverified in a browser; confirm intended behaviour before asserting.',
  },
  {
    id: 'form-explicit-date-in-switched-month',
    purpose: 'setting the date explicitly after switching to Feb makes the row appear in Feb',
    openedIn: 'Mar',
    switchTo: 'Feb',
    add: { description: 'QA-Explicit Feb', amount: '8.00', category: 'Food', date: '2026-02-11' },
    expectVisibleAfterSave: true,
    checkIn: 'Feb',
    note: 'Unverified in a browser.',
  },
  {
    id: 'form-save-hidden-by-active-filter',
    purpose: 'a Shopping row saved while the Food filter is active is hidden until the filter is cleared',
    openedIn: 'Mar',
    add: { description: 'QA-Hidden Shop', amount: '9.00', category: 'Shopping' },
    activeCategoryFilter: 'Food',
    expectVisibleAfterSave: false,
    checkIn: 'Mar',
    note: 'Choosing "All Categories" afterwards must show the row (assert visibility after reset).',
  },
];

/** After a successful save the form closes and text fields are cleared; category and date are kept. */
export const FORM_RESET_SCENARIO = {
  id: 'form-fields-after-save',
  add: { description: 'QA-Keep Fields', amount: '6.00', category: 'Shopping', date: '2026-03-21' } as ExpenseInput,
  expectFormClosedAfterSave: true,
  /** Values seen when "Add Expense" is clicked again. */
  expectAfterReopen: { description: '', amount: '', category: 'Shopping', date: '2026-03-21' },
  note: 'Unverified in a browser: derived from handleAdd clearing only fDesc/fAmt.',
};

/** 3 + 4. Seed for search-scope and category-sort scenarios. */
export const GAP_SEED: ExpenseInput[] = [
  { description: 'QA-Zed', amount: '7.00', category: 'Housing', date: '2026-03-07' },
  { description: 'QA-Yak', amount: '5.00', category: 'Shopping', date: '2026-03-08' },
  { description: 'QA-Café Müller', amount: '3.00', category: 'Food', date: '2026-03-09' },
  /** February row: lets a "2026-02" search prove other months are not searched from March. */
  { description: 'QA-FebRow', amount: '4.00', category: 'Food', date: '2026-02-09' },
];

export interface SearchScopeScenario {
  id: string;
  purpose: string;
  /** Month the search runs in (rows from GAP_SEED must have been added). */
  month: 'Mar';
  query: string;
  expectVisible: string[];
  expectHidden: string[];
  exactCount?: number;
  exactTotal?: number;
  note?: string;
}

export const SEARCH_SCOPE_SCENARIOS: SearchScopeScenario[] = [
  { id: 'scope-amount-not-searched', purpose: 'amount text is not searchable: "5.00" matches nothing', month: 'Mar', query: '5.00', expectVisible: [], expectHidden: ['QA-Zed', 'QA-Yak', 'QA-Café Müller'], exactCount: 0, exactTotal: 0, note: 'Seeded descriptions/categories/dates cannot contain "5.00".' },
  { id: 'scope-other-month-date', purpose: 'a Feb date fragment finds nothing while March is selected', month: 'Mar', query: '2026-02', expectVisible: [], expectHidden: ['QA-FebRow', 'QA-Zed', 'QA-Yak', 'QA-Café Müller'], exactCount: 0, exactTotal: 0 },
  { id: 'scope-partial-category', purpose: 'partial category text "ing" matches Housing and Shopping rows but not Food', month: 'Mar', query: 'ing', expectVisible: ['QA-Zed', 'QA-Yak'], expectHidden: ['QA-Café Müller', 'QA-FebRow'], note: 'Seeded descriptions may also contain "ing" (e.g. "Parking garage"); assert on QA rows only.' },
  { id: 'scope-nonascii-case-fold', purpose: 'upper-case non-ASCII query "CAFÉ" matches "QA-Café Müller" (toLowerCase folding)', month: 'Mar', query: 'CAFÉ', expectVisible: ['QA-Café Müller'], expectHidden: ['QA-Zed', 'QA-Yak'], exactCount: 1, exactTotal: 3 },
];

export interface CategorySortScenario {
  id: string;
  purpose: string;
  column: 'Category' | 'Amount';
  clicks: 1 | 2;
  /** Search typed AFTER the sort click, to check the sort survives a filter change. */
  searchAfterSort: string;
  /** Order of the QA rows in March (GAP_SEED minus QA-FebRow). */
  expectedOrder: string[];
  note?: string;
}

/** Categories: Housing (Zed), Shopping (Yak), Food (Café); amounts 7 / 5 / 3. */
export const CATEGORY_SORT_SCENARIOS: CategorySortScenario[] = [
  { id: 'catsort-desc', purpose: 'first click on Category: Shopping, Housing, Food', column: 'Category', clicks: 1, searchAfterSort: 'QA-', expectedOrder: ['QA-Yak', 'QA-Zed', 'QA-Café Müller'] },
  { id: 'catsort-asc', purpose: 'second click on Category: Food, Housing, Shopping', column: 'Category', clicks: 2, searchAfterSort: 'QA-', expectedOrder: ['QA-Café Müller', 'QA-Zed', 'QA-Yak'] },
  { id: 'sort-persists-after-search', purpose: 'Amount desc survives typing a search: Zed (7), Yak (5), Café (3)', column: 'Amount', clicks: 1, searchAfterSort: 'QA-', expectedOrder: ['QA-Zed', 'QA-Yak', 'QA-Café Müller'], note: 'sortBy/sortDir are component state not reset by search; unverified in a browser.' },
];
