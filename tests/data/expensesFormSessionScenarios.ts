/**
 * Datasets for Expenses behaviours NOT in expensesScenarios.ts,
 * expensesFilterSortScenarios.ts or expensesStateInteractionScenarios.ts:
 * form state after saving, a stale default date after switching month,
 * rows with an empty date, search edge inputs (amount text, whitespace-only,
 * regex characters), same-date ordering and session reset on sign-out.
 *
 * Data only: no spec consumes this file. Not executed; expectations are derived
 * from reading ExpensesTab / reducer in src/App.jsx (main):
 *  - handleAdd clears only description + amount and closes the form; date and
 *    category keep their last values (fDate / fCat are not reset)
 *  - fDate is initialised once from selectedMonth when ExpensesTab mounts, so
 *    switching month with the tab open does NOT update the form default date
 *  - handleAdd only checks `!fDesc || !fAmt`; an empty date is posted as ""
 *    and matches no month (getMonthTransactions uses startsWith "2026-MM")
 *  - search is `includes` on description, category or date text only
 *    (amount is NOT searched); it is a plain substring, not a regex
 *  - any truthy search string is applied untrimmed, so " " matches only text
 *    containing a space
 *  - LOGOUT resets state to initialState with regenerated transactions
 *
 * Seeded rows are random: assert on unique "QA-" rows only.
 */
import type { ExpenseInput } from './expensesScenarios';

/** Consecutive adds: the form keeps date + category from the previous save. */
export interface FormRetentionScenario {
  id: string;
  purpose: string;
  first: ExpenseInput;
  /** Second add fills only description + amount; date/category are what the form kept. */
  secondDescription: string;
  secondAmount: string;
  /** Values the form is expected to hold after the first save. */
  retainedCategory: string;
  retainedDate: string;
  /** Description and amount inputs are cleared after save. */
  descriptionAfterSave: '';
  amountAfterSave: '';
}

export const FORM_RETENTION_SCENARIO: FormRetentionScenario = {
  id: 'form-retains-date-category',
  purpose: 'after Save the form closes; on reopen description/amount are empty but date and category are the previous values',
  first: { description: 'QA-Retain1', amount: '12.00', category: 'Health', date: '2026-03-03' },
  secondDescription: 'QA-Retain2',
  secondAmount: '8.00',
  retainedCategory: 'Health',
  retainedDate: '2026-03-03',
  descriptionAfterSave: '',
  amountAfterSave: '',
};

/** Stale default date: form mounted in March, user then switches month. */
export interface StaleDefaultDateScenario {
  id: string;
  purpose: string;
  /** Month selected AFTER the Expenses tab (and form) is already open. */
  switchToMonth: 'Jan' | 'Feb';
  /** Default date shown by the form after the switch (still March: characterization). */
  formDefaultDateAfterSwitch: string;
  add: ExpenseInput;
  /** The row lands in March, so it is NOT visible in the month the user is looking at. */
  visibleInSelectedMonth: boolean;
  visibleIn: 'Mar';
  note: string;
}

export const STALE_DEFAULT_DATE_SCENARIOS: StaleDefaultDateScenario[] = [
  {
    id: 'stale-date-feb',
    purpose: 'open Expenses (March), switch to Feb, add without touching the date: row is booked in March',
    switchToMonth: 'Feb',
    formDefaultDateAfterSwitch: '2026-03-15',
    add: { description: 'QA-StaleFeb', amount: '7.00', category: 'Food' },
    visibleInSelectedMonth: false,
    visibleIn: 'Mar',
    note: 'Characterization of current behaviour; whether the default should follow the month is an unconfirmed policy. Does not apply if the tab is re-opened after the switch (it re-mounts).',
  },
  {
    id: 'stale-date-jan',
    purpose: 'same as above starting from January',
    switchToMonth: 'Jan',
    formDefaultDateAfterSwitch: '2026-03-15',
    add: { description: 'QA-StaleJan', amount: '7.00', category: 'Food' },
    visibleInSelectedMonth: false,
    visibleIn: 'Mar',
    note: 'Same note as stale-date-feb.',
  },
];

/** Rows with a cleared date input are accepted but belong to no month. */
export const EMPTY_DATE_SCENARIO = {
  id: 'date-empty',
  purpose: 'clearing the date input still posts the row (handleAdd does not validate date); it is visible in no month',
  input: { description: 'QA-NoDate', amount: '9.00', category: 'Food', date: '' } as ExpenseInput,
  postedToday: true,
  visibleInMonths: [] as Array<'Jan' | 'Feb' | 'Mar'>,
  hiddenIn: ['Jan', 'Feb', 'Mar'] as Array<'Jan' | 'Feb' | 'Mar'>,
  note: 'Gap, desired policy unconfirmed (assumed: reject). Total/count in every month are unchanged.',
};

/** Search edge inputs. Base rows: FILTER_SEED (QA-Alpha/Beta/Gamma). */
export interface SearchEdgeScenario {
  id: string;
  purpose: string;
  query: string;
  expectVisible: string[];
  expectHidden: string[];
  exactCount?: number;
  note?: string;
}

export const SEARCH_EDGE_SCENARIOS: SearchEdgeScenario[] = [
  { id: 'edge-amount-not-searchable', purpose: 'amount text is not searched: "250.50" matches no row', query: '250.50', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], note: 'Seeded rows cannot contain 250.50 in description/category/date, so empty state is expected.', exactCount: 0 },
  { id: 'edge-regex-literal', purpose: 'regex characters are treated literally: "QA-.*" matches nothing', query: 'QA-.*', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0 },
  { id: 'edge-paren-no-error', purpose: 'unbalanced "(" must not throw or blank the page; empty state shown', query: '(', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0 },
  { id: 'edge-whitespace-only', purpose: 'a single space is applied untrimmed: QA rows (no space in text) are hidden', query: ' ', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], note: 'Seeded descriptions with spaces (e.g. "Rent payment") still match, so no exact count. Characterization; trimming policy unconfirmed.' },
  { id: 'edge-leading-space', purpose: 'leading space also prevents a match', query: ' QA-Alpha', expectVisible: [], expectHidden: ['QA-Alpha'], exactCount: 0 },
  { id: 'edge-clear-restores', purpose: 'clearing a no-match query restores the QA rows (checked with search "QA-")', query: 'QA-', expectVisible: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], expectHidden: [], exactCount: 3, note: 'Run after filling "zzz-no-such-expense", then fill "QA-".' },
];

/** Same-date rows: relative order is a tie in the sort, but both must be listed. */
export const SAME_DATE_SCENARIO = {
  id: 'same-date-pair',
  purpose: 'two rows on the same date and category are both listed with their own amounts; filtered total is their exact sum',
  inputs: [
    { description: 'QA-SameDayA', amount: '33.33', category: 'Transport', date: '2026-03-25' },
    { description: 'QA-SameDayB', amount: '66.67', category: 'Transport', date: '2026-03-25' },
  ] as ExpenseInput[],
  search: 'QA-SameDay',
  expectedCount: 2,
  expectedTotal: 100,
};

/** Session reset: sign out discards added rows and the selected month. */
export const SESSION_RESET_SCENARIO = {
  id: 'logout-resets-added-rows',
  purpose: 'added rows are in-memory only: after Sign Out + login they are gone and the month is back to March',
  add: { description: 'QA-Ephemeral', amount: '15.00', category: 'Food', date: '2026-03-15' } as ExpenseInput,
  monthBeforeLogout: 'Feb' as const,
  expectedMonthAfterLogin: 'Mar' as const,
  expectHiddenAfterLogin: ['QA-Ephemeral'],
  note: 'LOGOUT returns initialState (selectedMonth 2). Login credentials come from the existing auth fixtures/env; none are stored here.',
};
