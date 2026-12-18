/**
 * Datasets for Expenses behaviours not yet in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesStateInteractionScenarios.ts:
 *  1. a row added while a sort is active lands in sorted position
 *  2. sort column/direction survive a month switch
 *  3. the Add form's default date is fixed at mount (does NOT follow the month buttons)
 *  4. search is a literal "includes" (regex/special characters are not interpreted)
 *  5. the month scope wins over a matching search
 *
 * Data only: no spec consumes this file. Not executed; expectations derive from
 * reading ExpensesTab in src/App.jsx (main):
 *  - sortBy/sortDir/search/catFilter/fDate are component state; selectedMonth is app state
 *  - fDate is initialised once from selectedMonth via useState and never updated
 *    (handleAdd only clears description/amount), so changing month does not change it
 *  - filtered = month rows -> category -> search (description|category|date, includes) -> sort
 *
 * Unique "QA-" tokens are used because seeded rows are random. Dataset 3 is a
 * characterization of current behaviour; the desired policy is unconfirmed.
 * Whether openExpensesSeeded() starts on March is assumed from existing data comments.
 */
import type { ExpenseInput } from './expensesScenarios';
import { FILTER_SEED } from './expensesFilterSortScenarios';

export { FILTER_SEED };

/** 1. Add a row while a sort is active. Start: FILTER_SEED seeded, search "QA-" (Alpha 10.00, Gamma 99.99, Beta 250.50). */
export interface SortAfterAddScenario {
  id: string;
  purpose: string;
  clicks: Array<'Date' | 'Category' | 'Amount'>;
  search: string;
  add: ExpenseInput;
  /** Full order of the QA- rows after the add (all amounts are distinct, so no ties). */
  expectedOrderAfterAdd: string[];
  countAfter: number;
  /** Exact total of the QA- rows after the add. */
  totalAfter: number;
}

export const SORT_AFTER_ADD_SCENARIOS: SortAfterAddScenario[] = [
  {
    id: 'sort-add-amount-asc',
    purpose: 'new 50.00 row is inserted between Alpha and Gamma when Amount ascending is active',
    clicks: ['Amount', 'Amount'],
    search: 'QA-',
    add: { description: 'QA-Mid', amount: '50.00', category: 'Food', date: '2026-03-25' },
    expectedOrderAfterAdd: ['QA-Alpha', 'QA-Mid', 'QA-Gamma', 'QA-Beta'],
    countAfter: 4,
    totalAfter: 410.49,
  },
  {
    id: 'sort-add-amount-desc',
    purpose: 'new 500.00 row becomes first when Amount descending is active',
    clicks: ['Amount'],
    search: 'QA-',
    add: { description: 'QA-Top', amount: '500.00', category: 'Housing', date: '2026-03-02' },
    expectedOrderAfterAdd: ['QA-Top', 'QA-Beta', 'QA-Gamma', 'QA-Alpha'],
    countAfter: 4,
    totalAfter: 860.49,
  },
  {
    id: 'sort-add-date-default',
    purpose: 'default Date desc: a row dated 2026-03-31 goes first, one dated 2026-03-01 goes last',
    clicks: [],
    search: 'QA-',
    add: { description: 'QA-Late', amount: '1.00', category: 'Food', date: '2026-03-31' },
    expectedOrderAfterAdd: ['QA-Late', 'QA-Beta', 'QA-Gamma', 'QA-Alpha'],
    countAfter: 4,
    totalAfter: 361.49,
  },
];

/** 2. Sort state persists across a month switch. */
export interface SortAcrossMonthScenario {
  id: string;
  purpose: string;
  extras: ExpenseInput[];
  clicks: Array<'Date' | 'Category' | 'Amount'>;
  search: string;
  otherMonth: 'Feb';
  /** Order in February with Amount desc still active. */
  expectedOrderInOtherMonth: string[];
  /** Back in March the same sort still applies to the FILTER_SEED rows. */
  expectedOrderBackInMarch: string[];
}

export const SORT_ACROSS_MONTH_SCENARIO: SortAcrossMonthScenario = {
  id: 'sort-persists-across-month',
  purpose: 'Amount-desc sort and the QA- search are local state and survive Mar -> Feb -> Mar',
  extras: [
    { description: 'QA-FebLow', amount: '5.00', category: 'Food', date: '2026-02-03' },
    { description: 'QA-FebHigh', amount: '70.00', category: 'Food', date: '2026-02-20' },
  ],
  clicks: ['Amount'],
  search: 'QA-',
  otherMonth: 'Feb',
  expectedOrderInOtherMonth: ['QA-FebHigh', 'QA-FebLow'],
  expectedOrderBackInMarch: ['QA-Beta', 'QA-Gamma', 'QA-Alpha'],
};

/** 3. Add form date default (characterization). */
export const FORM_DATE_DEFAULT_SCENARIO = {
  id: 'form-date-fixed-at-mount',
  purpose: 'form date is initialised once (2026-03-15 when opened in March); switching to Feb leaves it unchanged',
  startMonth: 'Mar' as const,
  switchTo: 'Feb' as const,
  expectedFormDateBeforeSwitch: '2026-03-15',
  expectedFormDateAfterSwitch: '2026-03-15',
  /** Added WITHOUT setting a date while Feb is selected. */
  add: { description: 'QA-NoDate', amount: '12.00', category: 'Food' } as ExpenseInput,
  expectedBookedDate: '2026-03-15',
  visibleInFebAfterAdd: false,
  visibleInMarAfterSwitch: true,
  note: 'Characterizes current behaviour; likely a defect if users expect the form to follow the selected month. Desired policy unconfirmed.',
};

/** 4. Search is a literal substring match; special characters are not regex. */
export interface LiteralSearchScenario {
  id: string;
  purpose: string;
  add: ExpenseInput;
  query: string;
  expectVisible: string[];
  /** Exact only because the query is unique to the added row. */
  exactCount: number;
  exactTotal: number;
}

export const LITERAL_SEARCH_SCENARIOS: LiteralSearchScenario[] = [
  { id: 'lit-parens-brackets', purpose: 'regex metacharacters in the query are matched literally', add: { description: 'QA-(Paren)+[x]', amount: '7.00', category: 'Food', date: '2026-03-08' }, query: '(paren)+[x]', expectVisible: ['QA-(Paren)+[x]'], exactCount: 1, exactTotal: 7 },
  { id: 'lit-dot-not-wildcard', purpose: '"." is not a wildcard: "qa.dot" must not match "QA-Dot"', add: { description: 'QA-Dot', amount: '3.00', category: 'Food', date: '2026-03-08' }, query: 'qa.dot', expectVisible: [], exactCount: 0, exactTotal: 0 },
  { id: 'lit-unicode-case', purpose: 'case-insensitive match on non-ASCII text', add: { description: 'QA-Café', amount: '4.50', category: 'Food', date: '2026-03-08' }, query: 'qa-café', expectVisible: ['QA-Café'], exactCount: 1, exactTotal: 4.5 },
];

/** 5. Month scope wins over a matching search. */
export const MONTH_SCOPE_OVER_SEARCH_SCENARIO = {
  id: 'month-scope-beats-search',
  purpose: 'a February row matching the search is not shown while March is selected, and appears after switching',
  add: { description: 'QA-FebScope', amount: '22.00', category: 'Food', date: '2026-02-14' } as ExpenseInput,
  query: 'QA-FebScope',
  expectedCountInMarch: 0,
  expectedTotalInMarch: 0,
  expectedCountInFeb: 1,
  expectedTotalInFeb: 22,
};
