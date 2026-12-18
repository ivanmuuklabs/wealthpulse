import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Additional Expenses datasets generated after PR #137. Data only: no spec
 * consumes this file yet. Complements expensesScenarios.ts,
 * expensesFilterScenarios.ts and expensesPeriodFilterScenarios.ts. Not
 * executed or type-checked.
 *
 * Basis: tests/helpers/expensesSetup.ts (Math.random stubbed to 0) gives every
 * month 15 lines / $1,382.00, all dated the 1st. With Math.random = 0,
 * generateTransactions() in src/App.jsx picks the FIRST description of each
 * category (Rent payment, Whole Foods, Gas station, Movie tickets, Pharmacy,
 * Electric bill, Amazon order, Netflix) and the low end of each amount range.
 * Sorting behaviour (Amount: largest first on first click, reversed on the
 * second; Date: newest first, flipped on click) is asserted in
 * tests/expenses.sorting.spec.ts, but only on the unfiltered ledger.
 *
 * Gap rationale: existing specs sort only the unfiltered ledger, and no spec
 * checks that a line added in one month stays out of the other months' totals
 * (PERIOD_SCENARIOS records visibleIn but nothing asserts the other months).
 */

type Month = 'Jan' | 'Feb' | 'Mar';

const SEEDED_LINES: Record<ExpenseCategory, number> = {
  Housing: 1, Food: 2, Transport: 2, Entertainment: 2,
  Health: 2, Utilities: 2, Shopping: 2, Subscriptions: 2,
};

const usdText = (n: number) =>
  `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ------------------------------------------------------------------ */
/* 1. Sorting while a category filter is active                        */
/* ------------------------------------------------------------------ */

export interface SortWithinFilterScenario {
  id: string;
  purpose: string;
  category: ExpenseCategory;
  /** Distinct-amount line added in Mar so the order is observable. */
  added: ExpenseInput;
  sortBy: 'Amount' | 'Date';
  /** Number of header clicks: 1 = first order, 2 = reversed. */
  clicks: 1 | 2;
  expectedRows: number;
  expectedTotal: number;
  /** Text of the first / last visible cell of the sorted column. */
  expectedFirst: string;
  expectedLast: string;
}

const AMOUNT_ADDED = 100;

export const SORT_WITHIN_FILTER_SCENARIOS: SortWithinFilterScenario[] = (
  ['Food', 'Transport', 'Entertainment'] as ExpenseCategory[]
).flatMap((category) => {
  const rows = SEEDED_LINES[category] + 1;
  const total = BASELINE.seededByCategory[category] + AMOUNT_ADDED;
  const seededLine = BASELINE.seededByCategory[category] / SEEDED_LINES[category];
  const added: ExpenseInput = {
    description: `Sort probe ${category}`,
    amount: String(AMOUNT_ADDED),
    category,
    date: '2026-03-28',
  };
  return [
    {
      id: `sf-${category.toLowerCase()}-amount-desc`,
      purpose: `${category} filter + Amount header: largest first, only ${category} lines listed`,
      category, added, sortBy: 'Amount', clicks: 1,
      expectedRows: rows, expectedTotal: total,
      expectedFirst: usdText(-AMOUNT_ADDED), expectedLast: usdText(-seededLine),
    },
    {
      id: `sf-${category.toLowerCase()}-amount-asc`,
      purpose: `${category} filter + second Amount click: smallest first, rows and total unchanged`,
      category, added, sortBy: 'Amount', clicks: 2,
      expectedRows: rows, expectedTotal: total,
      expectedFirst: usdText(-seededLine), expectedLast: usdText(-AMOUNT_ADDED),
    },
  ] as SortWithinFilterScenario[];
}).concat([
  {
    id: 'sf-food-date-newest-first',
    purpose: 'Food filter, default Date order: the added line (28th) leads, seeded lines (1st) follow',
    category: 'Food',
    added: { description: 'Sort probe Food', amount: String(AMOUNT_ADDED), category: 'Food', date: '2026-03-28' },
    sortBy: 'Date', clicks: 1 as 1,
    expectedRows: 3, expectedTotal: BASELINE.seededByCategory.Food + AMOUNT_ADDED,
    expectedFirst: '2026-03-28', expectedLast: '2026-03-01',
  },
  {
    id: 'sf-food-date-oldest-first',
    purpose: 'Food filter, one Date click (flips the default newest-first order): seeded 1st leads, 28th last',
    category: 'Food',
    added: { description: 'Sort probe Food', amount: String(AMOUNT_ADDED), category: 'Food', date: '2026-03-28' },
    sortBy: 'Date', clicks: 1 as 1,
    expectedRows: 3, expectedTotal: BASELINE.seededByCategory.Food + AMOUNT_ADDED,
    expectedFirst: '2026-03-01', expectedLast: '2026-03-28',
  },
]);
// NOTE: sf-food-date-newest-first asserts the order BEFORE any header click and
// sf-food-date-oldest-first after exactly one click; a spec must apply `clicks`
// only for the second (the first entry needs no click). Unverified in the app.

/* ------------------------------------------------------------------ */
/* 2. Search text edge cases on the seeded ledger (Mar)                */
/* ------------------------------------------------------------------ */

export interface SearchTextScenario {
  id: string;
  purpose: string;
  category: ExpenseCategory | 'All';
  search: string;
  expectedRows: number;
  expectedTotal: number;
  /** Variant of behaviour an existing spec already asserts: treat as suspected until run. */
  note?: string;
}

export const SEARCH_TEXT_SCENARIOS: SearchTextScenario[] = [
  { id: 'st-full-date', purpose: 'search by full seeded date matches every line (all dated the 1st)', category: 'All', search: '2026-03-01', expectedRows: BASELINE.count, expectedTotal: BASELINE.total },
  { id: 'st-month-prefix', purpose: 'search by YYYY-MM prefix matches the whole month', category: 'All', search: '2026-03', expectedRows: BASELINE.count, expectedTotal: BASELINE.total },
  { id: 'st-other-month-date', purpose: 'a February date string finds nothing while viewing March', category: 'All', search: '2026-02', expectedRows: 0, expectedTotal: 0 },
  { id: 'st-upper-case-vendor', purpose: 'search is case-insensitive for a seeded vendor', category: 'All', search: 'WHOLE FOODS', expectedRows: SEEDED_LINES.Food, expectedTotal: BASELINE.seededByCategory.Food, note: 'Seeded Food lines are both "Whole Foods" when Math.random = 0 (src/App.jsx).' },
  { id: 'st-single-rent', purpose: 'seeded rent description finds exactly the housing line', category: 'All', search: 'rent payment', expectedRows: 1, expectedTotal: BASELINE.seededByCategory.Housing },
  { id: 'st-partial-word', purpose: 'partial description fragment matches', category: 'All', search: 'netfl', expectedRows: SEEDED_LINES.Subscriptions, expectedTotal: BASELINE.seededByCategory.Subscriptions, note: 'Assumes substring matching, as the existing search spec implies; unverified for fragments.' },
  { id: 'st-leading-space', purpose: 'leading space in the search box: characterization only', category: 'All', search: ' rent', expectedRows: 0, expectedTotal: 0, note: 'Unverified: depends on whether search is trimmed. Do not assert until the policy is confirmed.' },
];

/* ------------------------------------------------------------------ */
/* 3. A line added in one month must not leak into the other months    */
/* ------------------------------------------------------------------ */

export interface MonthIsolationScenario {
  id: string;
  purpose: string;
  /** Line added through the form (explicit date inside `addedIn`). */
  added: ExpenseInput;
  addedIn: Month;
  expected: Record<Month, { rows: number; total: number }>;
}

const ISOLATION_AMOUNT = 250;
const MONTH_DATE: Record<Month, string> = { Jan: '2026-01-20', Feb: '2026-02-20', Mar: '2026-03-20' };

export const MONTH_ISOLATION_SCENARIOS: MonthIsolationScenario[] = (['Jan', 'Feb', 'Mar'] as Month[]).map(
  (addedIn): MonthIsolationScenario => {
    const expected = {} as MonthIsolationScenario['expected'];
    (['Jan', 'Feb', 'Mar'] as Month[]).forEach((m) => {
      const hit = m === addedIn;
      expected[m] = {
        rows: BASELINE.count + (hit ? 1 : 0),
        total: BASELINE.total + (hit ? ISOLATION_AMOUNT : 0),
      };
    });
    return {
      id: `iso-add-in-${addedIn.toLowerCase()}`,
      purpose: `line added in ${addedIn} moves only the ${addedIn} count and total`,
      added: { description: `Isolation probe ${addedIn}`, amount: String(ISOLATION_AMOUNT), category: 'Shopping', date: MONTH_DATE[addedIn] },
      addedIn,
      expected,
    };
  },
);

/* ------------------------------------------------------------------ */
/* 4. Category filter persists across a period change after an add     */
/* ------------------------------------------------------------------ */

export interface FilterPersistAfterAddScenario {
  id: string;
  purpose: string;
  added: ExpenseInput;
  addedIn: Month;
  category: ExpenseCategory;
  /** Month to switch to with the filter still applied. */
  switchTo: Month;
  expectedRows: number;
  expectedTotal: number;
}

export const FILTER_PERSIST_AFTER_ADD_SCENARIOS: FilterPersistAfterAddScenario[] = [
  {
    id: 'fp-food-feb-line-stays-in-feb',
    purpose: 'Food line added in Feb is absent from Mar under the Food filter (seeded Mar Food only)',
    added: { description: 'Persist probe', amount: '40', category: 'Food', date: '2026-02-20' },
    addedIn: 'Feb', category: 'Food', switchTo: 'Mar',
    expectedRows: SEEDED_LINES.Food, expectedTotal: BASELINE.seededByCategory.Food,
  },
  {
    id: 'fp-food-feb-line-visible-in-feb',
    purpose: 'Food filter kept while switching back to Feb shows the added line plus seeded Food',
    added: { description: 'Persist probe', amount: '40', category: 'Food', date: '2026-02-20' },
    addedIn: 'Feb', category: 'Food', switchTo: 'Feb',
    expectedRows: SEEDED_LINES.Food + 1, expectedTotal: BASELINE.seededByCategory.Food + 40,
  },
  {
    id: 'fp-housing-jan-second-rent',
    purpose: 'a second Housing line in Jan doubles the Jan Housing slice, Mar stays at one rent line',
    added: { description: 'Persist probe rent', amount: '100', category: 'Housing', date: '2026-01-20' },
    addedIn: 'Jan', category: 'Housing', switchTo: 'Mar',
    expectedRows: SEEDED_LINES.Housing, expectedTotal: BASELINE.seededByCategory.Housing,
  },
];

/* ------------------------------------------------------------------ */
/* 5. "N transactions" counter label under filters                     */
/* ------------------------------------------------------------------ */

export interface CountLabelScenario {
  id: string;
  purpose: string;
  category: ExpenseCategory | 'All';
  search: string;
  expectedLabel: string;
  note?: string;
}

export const COUNT_LABEL_SCENARIOS: CountLabelScenario[] = [
  { id: 'cl-all', purpose: 'unfiltered Mar ledger', category: 'All', search: '', expectedLabel: `${BASELINE.count} transactions` },
  { id: 'cl-food', purpose: 'Food slice count', category: 'Food', search: '', expectedLabel: `${SEEDED_LINES.Food} transactions` },
  { id: 'cl-housing-singular', purpose: 'single line uses the singular form', category: 'Housing', search: '', expectedLabel: '1 transaction', note: 'ExpensesPage.transactionCount accepts "transactions?"; singular rendering is unverified in the app.' },
  { id: 'cl-no-hit', purpose: 'no-hit search label', category: 'All', search: 'zzz-no-such-vendor', expectedLabel: '0 transactions', note: 'Unverified: label wording for an empty result.' },
];
