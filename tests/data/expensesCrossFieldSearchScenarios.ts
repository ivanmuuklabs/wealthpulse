/**
 * Datasets for Expenses search behaviour NOT covered by expensesFilterSortScenarios.ts
 * or expensesNegativeFilterScenarios.ts (PR #130): the search box matches
 * description OR category OR date text, so category names, partial dates, other
 * months' dates, amounts and whitespace-only queries are critical edge inputs.
 *
 * Data only: no spec consumes this file. Not executed. Expectations derive from
 * reading ExpensesTab in src/App.jsx (main):
 *   - `if (search)` is truthy for " " (no trim), so a whitespace-only query filters
 *   - match = description.includes(q) || category.toLowerCase().includes(q) || date.includes(q)
 *   - the amount is NOT searched; rows are scoped to the selected month first
 *   - handleAdd only checks `!fDesc || !fAmt`; the date is not validated
 *
 * Use with FILTER_SEED (QA-Alpha Food 03-05, QA-Beta Shopping 03-20, QA-Gamma Food 03-12).
 * Seeded rows are random, so only assert on QA- rows, or on exact count/total
 * where the entry sets exactCount/exactTotal (those need no seeded row to match).
 */
import { FILTER_SEED } from './expensesFilterSortScenarios';
import type { ExpenseInput } from './expensesScenarios';

export { FILTER_SEED };

export interface CrossFieldSearchScenario {
  id: string;
  purpose: string;
  category: 'All' | 'Food' | 'Shopping';
  query: string;
  expectVisible: string[];
  expectHidden: string[];
  /** Only set when no seeded row can match, so the exact filtered result is deterministic. */
  exactCount?: number;
  exactTotal?: number;
  note?: string;
}

/** Search hitting the category / date fields (rows must show or hide accordingly). */
export const CROSS_FIELD_SEARCH_SCENARIOS: CrossFieldSearchScenario[] = [
  { id: 'xf-category-name-food', purpose: 'category name typed in search matches by category, case-insensitively', category: 'All', query: 'FOOD', expectVisible: ['QA-Alpha', 'QA-Gamma'], expectHidden: ['QA-Beta'] },
  { id: 'xf-category-name-shopping', purpose: 'second category name matches only its own row', category: 'All', query: 'shopping', expectVisible: ['QA-Beta'], expectHidden: ['QA-Alpha', 'QA-Gamma'] },
  { id: 'xf-partial-date-day', purpose: 'partial date (day prefix) matches one seeded row', category: 'All', query: '2026-03-12', expectVisible: ['QA-Gamma'], expectHidden: ['QA-Alpha', 'QA-Beta'] },
  { id: 'xf-partial-date-suffix', purpose: 'date fragment from the middle of the string matches', category: 'All', query: '-03-05', expectVisible: ['QA-Alpha'], expectHidden: ['QA-Beta', 'QA-Gamma'] },
  { id: 'xf-whitespace-only', purpose: 'a single space is not ignored: QA- rows have no space in any field, so they are hidden', category: 'All', query: ' ', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], note: 'Characterization of current behaviour (no trim); desired policy unconfirmed.' },
];

/** Searches that must yield the empty state, with a deterministic count/total. */
export const CROSS_FIELD_EMPTY_SCENARIOS: CrossFieldSearchScenario[] = [
  { id: 'xfe-other-month-date', purpose: 'February date text while March is selected: rows are month-scoped first', category: 'All', query: '2026-02', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0, exactTotal: 0 },
  { id: 'xfe-after-range-date', purpose: 'April date text matches nothing in the seeded Jan-Mar data', category: 'All', query: '2026-04', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0, exactTotal: 0 },
  { id: 'xfe-category-plural', purpose: 'category name with extra letter does not match', category: 'All', query: 'foods', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Gamma'], exactCount: 0, exactTotal: 0 },
  { id: 'xfe-amount-not-searchable', purpose: 'amount text is not a searchable field', category: 'All', query: '250.50', expectVisible: [], expectHidden: ['QA-Beta'], exactCount: 0, exactTotal: 0 },
  { id: 'xfe-currency-formatted', purpose: 'currency-formatted amount as shown in the table does not match', category: 'All', query: '-$250.50', expectVisible: [], expectHidden: ['QA-Beta'], exactCount: 0, exactTotal: 0 },
  { id: 'xfe-category-icon', purpose: 'category emoji icon is not part of the searchable text', category: 'All', query: '🍽️', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Gamma'], exactCount: 0, exactTotal: 0 },
  { id: 'xfe-shopping-filter-food-word', purpose: 'category word of another category under a category filter (AND)', category: 'Shopping', query: 'food', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0, exactTotal: 0 },
  { id: 'xfe-food-filter-shopping-word', purpose: 'category word of another category under a category filter (AND), reverse', category: 'Food', query: 'shopping', expectVisible: [], expectHidden: ['QA-Alpha', 'QA-Beta', 'QA-Gamma'], exactCount: 0, exactTotal: 0 },
];

export interface InvalidDateScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** Current behaviour: handleAdd does not validate the date, so the row is posted. */
  postedToday: true;
  /** Row must be visible in none of Jan/Feb/Mar (date does not start with 2026-MM). */
  visibleIn: null;
  note: string;
}

/** Add-form date edge cases not covered by PERIOD_SCENARIOS (which only uses valid ISO dates). */
export const INVALID_DATE_SCENARIOS: InvalidDateScenario[] = [
  { id: 'date-empty', purpose: 'cleared date input: row is accepted but appears in no month', input: { description: 'QA-NoDate', amount: '12.00', category: 'Food', date: '' }, postedToday: true, visibleIn: null, note: 'Gap (assumed policy: reject). Unverified in the browser: whether the date input accepts an empty fill.' },
  { id: 'date-far-future', purpose: 'year 9999: accepted but in no period', input: { description: 'QA-FarFuture', amount: '12.00', category: 'Food', date: '9999-12-31' }, postedToday: true, visibleIn: null, note: 'Characterization only; the date input range is browser-dependent.' },
];
