/**
 * Additional datasets for the Expenses tab, generated after PR #155.
 * Complements expensesScenarios.ts, expensesSearchSortScenarios.ts and
 * expensesFilterStateScenarios.ts. Data only: no spec consumes it yet.
 *
 * Areas NOT covered by those files (nor by the Expenses specs read for this run):
 *  - Add-expense form defaults/state (date default, retained category/date, drafts)
 *  - What happens to search/category/sort/form state when leaving the Expenses tab
 *  - Per-vendor search baselines and substring traps (partial matches, date digits)
 *  - Footer singular/plural wording
 *  - Sort direction cycle and reset when switching column
 *  - Category filter + a line added to ANOTHER month
 *  - Unusual numeric input accepted by <input type="number">
 *
 * Basis: ExpensesTab / handleAdd / reducer in src/App.jsx (main), with
 * Math.random stubbed to 0 (tests/helpers/expensesSetup.ts). Seeded lines per month:
 *   Rent payment 1 x 1,200 | Whole Foods 2 x 8 | Gas station 2 x 5 | Movie tickets 2 x 10
 *   Pharmacy 2 x 15 | Electric bill 2 x 30 | Amazon order 2 x 15 | Netflix 2 x 8
 *   => 15 lines / $1,382.00, all dated the 1st of their month.
 * NOT executed: expectations are derived from source reading. Entries with a
 * `note` rely on derived assumptions; verify in CI before asserting.
 */

import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

type Month = 'Jan' | 'Feb' | 'Mar';

/**
 * Form date default. fDate is initialised with useState from selectedMonth only when
 * ExpensesTab mounts, so a month switch made INSIDE the tab does not update it.
 */
export const FORM_DEFAULT_DATE_SCENARIOS = [
  {
    id: 'fdd-remount-after-month-change-jan',
    purpose: 'month picked on Charts, then Expenses opened: form date defaults to the 15th of that month',
    monthPickedOnCharts: 'Jan' as Month,
    expectedFormDate: '2026-01-15',
  },
  {
    id: 'fdd-remount-after-month-change-feb',
    purpose: 'same for February',
    monthPickedOnCharts: 'Feb' as Month,
    expectedFormDate: '2026-02-15',
  },
  {
    id: 'fdd-stale-date-after-in-tab-switch',
    purpose: 'Expenses opened in March, Feb clicked inside the tab: form date is still 2026-03-15, so a default-dated line lands in March, not the viewed month',
    openIn: 'Mar' as Month,
    switchInTabTo: 'Feb' as Month,
    expectedFormDate: '2026-03-15',
    add: { description: 'Stale date probe', amount: '10' } as ExpenseInput,
    feb: { expectedRows: 15, expectedTotal: 1382 },
    mar: { expectedRows: 16, expectedTotal: 1392 },
    note: 'Characterization of current behaviour (derived from useState initialiser); likely a UX defect, so confirm the desired policy before asserting.',
  },
];

/** Form state that survives or is lost between interactions. */
export const FORM_STATE_SCENARIOS = [
  {
    id: 'fst-category-date-retained-after-save',
    purpose: 'after a save only description and amount are cleared; category and date keep the last values',
    first: { description: 'Retain probe', amount: '12', category: 'Health' as ExpenseCategory, date: '2026-03-20' } as ExpenseInput,
    expectedAfterReopen: { description: '', amount: '', category: 'Health', date: '2026-03-20' },
  },
  {
    id: 'fst-failed-save-keeps-inputs',
    purpose: 'Save with description but no amount posts nothing and keeps the typed description',
    typed: { description: 'Keep me', amount: '' },
    expectedRows: 15,
    expectedTotal: 1382,
    expectedDescriptionValue: 'Keep me',
  },
  {
    id: 'fst-draft-survives-form-toggle',
    purpose: 'closing the form with Add Expense (no save) keeps the draft; reopening shows it',
    typed: { description: 'Draft', amount: '12' },
    expectedAfterReopen: { description: 'Draft', amount: '12' },
    expectedRows: 15,
  },
];

/**
 * Leaving the Expenses tab unmounts ExpensesTab, so its local state (search, category,
 * sort, form) is lost, while transactions (global reducer state) are kept.
 */
export const TAB_STATE_RESET_SCENARIO = {
  id: 'tsr-leave-and-return',
  purpose: 'search, category filter and sort are reset after Charts -> Expenses; added lines remain',
  seed: { description: 'Survivor', amount: '25', category: 'Food' as ExpenseCategory, date: '2026-03-15' } as ExpenseInput,
  stateBeforeLeaving: { query: 'whole', category: 'Food' as ExpenseCategory, sortClicks: { column: 'Amount' as const, clicks: 1 } },
  expectedAfterReturn: {
    searchValue: '',
    categoryValue: 'All',
    rows: 16, // 15 seeded + Survivor
    total: 1407, // 1,382 + 25
  },
  note: 'Derived from React unmount semantics; sort state is not directly visible except through row order.',
};

/** Per-vendor search baselines (seeded descriptions not used by existing search datasets). */
export const VENDOR_SEARCH_BASELINE = [
  { id: 'vend-gas', query: 'gas', expectedRows: 2, expectedTotal: 10 },
  { id: 'vend-tickets', query: 'tickets', expectedRows: 2, expectedTotal: 20 },
  { id: 'vend-bill', query: 'bill', expectedRows: 2, expectedTotal: 60 },
  { id: 'vend-order', query: 'order', expectedRows: 2, expectedTotal: 30 },
  { id: 'vend-pharmacy', query: 'pharmacy', expectedRows: 2, expectedTotal: 30 },
];

/** Substring traps: partial text matches several fields at once. */
export const SEARCH_SUBSTRING_TRAPS = [
  {
    id: 'trap-ent-multi-field',
    purpose: '"ent" matches "Rent payment" (description) and the Entertainment category lines',
    month: 'Mar' as Month,
    query: 'ent',
    expectedRows: 3,
    expectedTotal: 1220,
    note: 'Derived from the seeded description list; no other seeded description or category contains "ent".',
  },
  {
    id: 'trap-sub-category-prefix',
    purpose: 'category prefix "sub" returns the Subscriptions lines',
    month: 'Mar' as Month,
    query: 'sub',
    expectedRows: 2,
    expectedTotal: 16,
  },
  {
    id: 'trap-date-day-digits',
    purpose: '"-01" matches the day part of every seeded date (all dated the 1st)',
    month: 'Mar' as Month,
    query: '-01',
    expectedRows: 15,
    expectedTotal: 1382,
  },
  {
    id: 'trap-date-year-only',
    purpose: '"2026" matches every line through the date column',
    month: 'Feb' as Month,
    query: '2026',
    expectedRows: 15,
    expectedTotal: 1382,
  },
  {
    id: 'trap-date-wrong-day',
    purpose: '"-02" finds nothing in March (seeded dates are 2026-03-01)',
    month: 'Mar' as Month,
    query: '-02',
    expectedRows: 0,
    expectedTotal: 0,
  },
];

/** Footer wording: "1 transaction" vs "N transactions". */
export const FOOTER_PLURALITY_SCENARIOS = [
  { id: 'plur-zero', query: 'zzz-no-such-vendor', expectedFooter: '0 transactions' },
  { id: 'plur-one', query: 'rent payment', expectedFooter: '1 transaction' },
  { id: 'plur-two', query: 'netflix', expectedFooter: '2 transactions' },
];

/**
 * Sort direction cycle: same column toggles desc/asc; a different column resets to desc.
 * Each step lists the header clicked and the order the two added lines must show.
 */
export const SORT_CYCLE_SCENARIO = {
  id: 'cycle-amount-then-category',
  purpose: 'Amount: desc, asc, desc on repeated clicks; then Category starts at desc, not at the previous asc',
  seed: [
    { description: 'Cycle big', amount: '9999.99', category: 'Utilities' as ExpenseCategory, date: '2026-03-15' },
    { description: 'Cycle small', amount: '0.01', category: 'Food' as ExpenseCategory, date: '2026-03-15' },
  ] as ExpenseInput[],
  steps: [
    { click: 'Amount' as const, expectedOrder: ['Cycle big', 'Cycle small'] }, // desc
    { click: 'Amount' as const, expectedOrder: ['Cycle small', 'Cycle big'] }, // asc
    { click: 'Amount' as const, expectedOrder: ['Cycle big', 'Cycle small'] }, // desc again
    { click: 'Amount' as const, expectedOrder: ['Cycle small', 'Cycle big'] }, // asc (set up for reset)
    // Category resets to desc: Utilities before Food. If the old asc leaked, Food would be first.
    { click: 'Category' as const, expectedOrder: ['Cycle big', 'Cycle small'] },
  ],
};

/** Category filter stays applied while a line is added to a different month, then that month is opened. */
export const FILTER_CROSS_MONTH_ADD_SCENARIO = {
  id: 'fcm-food-filter-jan-line',
  purpose: 'Food filter in March ignores a Jan Food line; after switching to Jan (filter persists) it appears',
  filter: 'Food' as ExpenseCategory,
  add: { description: 'Jan food', amount: '44.00', category: 'Food' as ExpenseCategory, date: '2026-01-15' } as ExpenseInput,
  mar: { expectedRows: 2, expectedTotal: 16 },
  jan: { expectedRows: 3, expectedTotal: 60 },
};

/** Numeric forms accepted by <input type="number"> that parseFloat turns into amounts. */
export const NUMERIC_INPUT_SCENARIOS = [
  {
    id: 'num-exponent',
    purpose: 'exponent notation is accepted by the number input and booked as 100',
    input: { description: 'Exponent probe', amount: '1e2' } as ExpenseInput,
    expectedCell: '-$100.00',
    expectedTotal: 1482,
    note: 'Unverified: whether the browser/fill accepts "1e2"; the row asserts parseFloat("1e2") = 100.',
  },
  {
    id: 'num-leading-dot',
    purpose: 'amount without a leading zero',
    input: { description: 'Leading dot', amount: '.5' } as ExpenseInput,
    expectedCell: '-$0.50',
    expectedTotal: 1382.5,
    note: 'Unverified: same caveat as num-exponent.',
  },
];
