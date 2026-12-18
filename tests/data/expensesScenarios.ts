/**
 * Test datasets for critical Expenses scenarios.
 *
 * Baseline (see tests/helpers/expensesSetup.ts, Math.random stubbed to 0):
 * each month holds 15 lines totalling $1,382.00. Seeded spend per category and
 * the budgets come from `initialState.budgets` in src/App.jsx.
 *
 * Data only: no spec consumes this file yet. Field shapes match
 * ExpensesPage.NewExpense (description, amount string, category, ISO date).
 * `expected` describes the outcome under CURRENT app behaviour (derived from
 * reading handleAdd / reducer in src/App.jsx, not executed).
 */

export type ExpenseCategory =
  | 'Housing' | 'Food' | 'Transport' | 'Entertainment'
  | 'Health' | 'Utilities' | 'Shopping' | 'Subscriptions';

export interface ExpenseInput {
  description: string;
  amount: string;
  category?: ExpenseCategory;
  date?: string;
}

export interface ExpenseScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** Whether the app currently posts the line (form closes, row created). */
  postedToday: boolean;
  /** Period (month) the line is visible in; null = visible in no period. */
  visibleIn: 'Jan' | 'Feb' | 'Mar' | null;
  /** Desired-policy note where current behaviour is a known/assumed gap. */
  note?: string;
}

/** Seeded per-month figures and budgets (src/App.jsx). */
export const BASELINE = {
  total: 1382,
  count: 15,
  seededByCategory: {
    Housing: 1200, Food: 16, Transport: 10, Entertainment: 20,
    Health: 30, Utilities: 60, Shopping: 30, Subscriptions: 16,
  },
  budgets: {
    Housing: 2000, Food: 600, Transport: 300, Entertainment: 200,
    Health: 300, Utilities: 400, Shopping: 400, Subscriptions: 150,
  },
} as const;

/** Amount precision, magnitude and formatting. Default date (2026-03-15) is used. */
export const AMOUNT_SCENARIOS: ExpenseScenario[] = [
  { id: 'amt-min-cent', purpose: 'smallest valid amount', input: { description: 'Min cent', amount: '0.01' }, postedToday: true, visibleIn: 'Mar' },
  { id: 'amt-two-decimals', purpose: 'typical decimal amount', input: { description: 'Two decimals', amount: '19.99' }, postedToday: true, visibleIn: 'Mar' },
  { id: 'amt-float-sum-a', purpose: 'float-sum trap (0.1 + 0.2): pair with amt-float-sum-b, total must move by exactly 0.30', input: { description: 'Float A', amount: '0.10' }, postedToday: true, visibleIn: 'Mar' },
  { id: 'amt-float-sum-b', purpose: 'second half of float-sum trap', input: { description: 'Float B', amount: '0.20' }, postedToday: true, visibleIn: 'Mar' },
  { id: 'amt-three-decimals', purpose: 'sub-cent precision: parseFloat keeps 3 decimals, display rounds to 2', input: { description: 'Sub-cent', amount: '10.005' }, postedToday: true, visibleIn: 'Mar', note: 'Unverified: rounding policy for sub-cent input is not documented.' },
  { id: 'amt-thousands', purpose: 'thousands separator in the ledger and total', input: { description: 'Four figures', amount: '1234.56' }, postedToday: true, visibleIn: 'Mar' },
  { id: 'amt-large', purpose: 'large value formatting', input: { description: 'Large invoice', amount: '9999999.99' }, postedToday: true, visibleIn: 'Mar' },
  { id: 'amt-integer', purpose: 'integer amount shown with .00', input: { description: 'Whole dollars', amount: '250' }, postedToday: true, visibleIn: 'Mar' },
];

/** Invalid amounts / descriptions. Rows 1-3 are the known gaps from PR #76. */
export const INVALID_INPUT_SCENARIOS: ExpenseScenario[] = [
  { id: 'inv-negative', purpose: 'negative amount', input: { description: 'Negative probe', amount: '-50' }, postedToday: true, visibleIn: 'Mar', note: 'Gap: desired policy is reject (assumed, unconfirmed).' },
  { id: 'inv-zero', purpose: 'zero amount', input: { description: 'Zero probe', amount: '0' }, postedToday: true, visibleIn: 'Mar', note: 'Gap: desired policy is reject (assumed, unconfirmed).' },
  { id: 'inv-whitespace-desc', purpose: 'whitespace-only description', input: { description: '   ', amount: '20' }, postedToday: true, visibleIn: 'Mar', note: 'Gap: description is not trimmed.' },
  { id: 'inv-negative-cent', purpose: 'boundary just below zero', input: { description: 'Neg cent', amount: '-0.01' }, postedToday: true, visibleIn: 'Mar', note: 'Gap: same control as inv-negative.' },
  { id: 'inv-empty-desc', purpose: 'empty description is rejected', input: { description: '', amount: '25' }, postedToday: false, visibleIn: null },
  { id: 'inv-empty-amount', purpose: 'empty amount is rejected', input: { description: 'No amount', amount: '' }, postedToday: false, visibleIn: null },
];

/** Text content: special characters, escaping and length. */
export const DESCRIPTION_SCENARIOS: ExpenseScenario[] = [
  { id: 'desc-html', purpose: 'markup must render as text, not execute', input: { description: '<b>bold</b> & <script>alert(1)</script>', amount: '5' }, postedToday: true, visibleIn: 'Mar' },
  { id: 'desc-unicode', purpose: 'non-ASCII text', input: { description: 'Café Müller – 東京 ☕', amount: '7.50' }, postedToday: true, visibleIn: 'Mar' },
  { id: 'desc-quotes', purpose: 'quotes and apostrophes', input: { description: `O'Brien "catering"`, amount: '30' }, postedToday: true, visibleIn: 'Mar' },
  { id: 'desc-long', purpose: '200-character description: layout must not break', input: { description: 'L'.repeat(200), amount: '12' }, postedToday: true, visibleIn: 'Mar', note: 'No maximum length is enforced today (from handleAdd).' },
  { id: 'desc-padded', purpose: 'leading/trailing spaces around a real description', input: { description: '  Padded vendor  ', amount: '9' }, postedToday: true, visibleIn: 'Mar', note: 'Search/match behaviour with untrimmed text is unverified.' },
  { id: 'desc-search-collision', purpose: 'description equal to a category name: search matches both fields', input: { description: 'Health', amount: '11', category: 'Food' }, postedToday: true, visibleIn: 'Mar' },
];

/** Period cut-off. Seeded months are Jan-Mar 2026 only. */
export const PERIOD_SCENARIOS: ExpenseScenario[] = [
  { id: 'per-jan-first', purpose: 'first day of January', input: { description: 'Jan 1', amount: '10', date: '2026-01-01' }, postedToday: true, visibleIn: 'Jan' },
  { id: 'per-jan-last', purpose: 'last day of January (cut-off)', input: { description: 'Jan 31', amount: '10', date: '2026-01-31' }, postedToday: true, visibleIn: 'Jan' },
  { id: 'per-feb-last', purpose: 'last day of February 2026 (non-leap)', input: { description: 'Feb 28', amount: '10', date: '2026-02-28' }, postedToday: true, visibleIn: 'Feb' },
  { id: 'per-mar-first', purpose: 'first day of March', input: { description: 'Mar 1', amount: '10', date: '2026-03-01' }, postedToday: true, visibleIn: 'Mar' },
  { id: 'per-mar-last', purpose: 'last day of March (cut-off)', input: { description: 'Mar 31', amount: '10', date: '2026-03-31' }, postedToday: true, visibleIn: 'Mar' },
  { id: 'per-before-range', purpose: 'December 2025: accepted but in no period (characterization)', input: { description: 'Dec 31 2025', amount: '10', date: '2025-12-31' }, postedToday: true, visibleIn: null },
  { id: 'per-after-range', purpose: 'April 2026: accepted but in no period (matches PR #76 characterization)', input: { description: 'Apr 1', amount: '10', date: '2026-04-01' }, postedToday: true, visibleIn: null },
  { id: 'per-prior-year-same-month', purpose: 'March of another year: month-filter must not mix years', input: { description: 'Mar 2025', amount: '10', date: '2025-03-15' }, postedToday: true, visibleIn: null, note: 'Unverified: depends on whether the period filter compares year as well as month.' },
];

/**
 * Budget thresholds per category (amount to add on top of the seeded spend).
 * exact = lands on 100% of the budget; over = exceeds it by $1.00.
 */
export const BUDGET_THRESHOLD_SCENARIOS = (
  Object.keys(BASELINE.budgets) as ExpenseCategory[]
).flatMap((category) => {
  const remaining = BASELINE.budgets[category] - BASELINE.seededByCategory[category];
  const fmt = (n: number) => n.toFixed(2);
  return [
    {
      id: `bud-${category.toLowerCase()}-exact`,
      category,
      input: { description: `${category} to budget`, amount: fmt(remaining), category } as ExpenseInput,
      expectedSpent: BASELINE.budgets[category],
      expectedBudget: BASELINE.budgets[category],
      expectedPercent: 100,
      expectedOver: false,
    },
    {
      id: `bud-${category.toLowerCase()}-over`,
      category,
      input: { description: `${category} over budget`, amount: fmt(remaining + 1), category } as ExpenseInput,
      expectedSpent: BASELINE.budgets[category] + 1,
      expectedBudget: BASELINE.budgets[category],
      expectedPercent: Math.round(((BASELINE.budgets[category] + 1) / BASELINE.budgets[category]) * 100),
      expectedOver: true,
    },
  ];
});

/** Bulk posting for total-accuracy checks: 10 x 0.10 must add exactly $1.00. */
export const BULK_SCENARIO = {
  id: 'bulk-ten-dimes',
  inputs: Array.from({ length: 10 }, (_, i): ExpenseInput => ({
    description: `Dime ${i + 1}`,
    amount: '0.10',
  })),
  expectedTotal: BASELINE.total + 1,
  expectedCount: BASELINE.count + 10,
};

/** Duplicate postings must each be booked (no silent de-duplication). */
export const DUPLICATE_SCENARIO = {
  id: 'dup-identical',
  inputs: [
    { description: 'Duplicate invoice', amount: '45.00', date: '2026-03-10' },
    { description: 'Duplicate invoice', amount: '45.00', date: '2026-03-10' },
  ] as ExpenseInput[],
  expectedCount: BASELINE.count + 2,
  expectedTotal: BASELINE.total + 90,
  note: 'Assumes no duplicate-detection policy; confirm with the product owner.',
};

/**
 * Valid postings viewed through a category filter and/or search (added after PR #87,
 * which covers one Food example in tests/expenses.happy-extra.spec.ts).
 * Seeded counts/totals per category are in tests/helpers/expensesSetup.ts (SEED).
 * Expected values are derived from the seed and the amount posted, not executed.
 * `searchTerm` is typed after the category filter is applied; `expectedRows` and
 * `expectedTotal` are what the ledger should then show (Mar, default date).
 */
export interface FilterSearchComboScenario {
  id: string;
  purpose: string;
  input: ExpenseInput & { category: ExpenseCategory };
  filterCategory: ExpenseCategory;
  searchTerm?: string;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

export const FILTER_SEARCH_COMBO_SCENARIOS: FilterSearchComboScenario[] = [
  { id: 'combo-food-own-filter', purpose: 'posted line counted in its own category filter', input: { description: 'Team lunch', amount: '40.00', category: 'Food' }, filterCategory: 'Food', expectedRows: 3, expectedTotal: 56 },
  { id: 'combo-housing-own-filter', purpose: 'single-seed category (1 row) grows to 2', input: { description: 'Rent deposit', amount: '500.00', category: 'Housing' }, filterCategory: 'Housing', expectedRows: 2, expectedTotal: 1700 },
  { id: 'combo-transport-search-unique', purpose: 'unique description found by search inside its filter', input: { description: 'Airport shuttle', amount: '35.50', category: 'Transport' }, filterCategory: 'Transport', searchTerm: 'airport shuttle', expectedRows: 1, expectedTotal: 35.5 },
  { id: 'combo-health-search-case', purpose: 'search is case-insensitive on a posted line', input: { description: 'Dental Checkup', amount: '120.00', category: 'Health' }, filterCategory: 'Health', searchTerm: 'DENTAL', expectedRows: 1, expectedTotal: 120, note: 'Case-insensitivity assumed from existing search specs; verify.' },
  { id: 'combo-cross-category-hidden', purpose: 'posted Food line is absent under a Utilities filter', input: { description: 'Team lunch', amount: '40.00', category: 'Food' }, filterCategory: 'Utilities', expectedRows: 2, expectedTotal: 60 },
  { id: 'combo-search-no-match-in-filter', purpose: 'term matches the posted line but another category filter is active: empty state', input: { description: 'Gym pass', amount: '25.00', category: 'Health' }, filterCategory: 'Subscriptions', searchTerm: 'gym pass', expectedRows: 0, expectedTotal: 0, note: 'Total text for an empty result is unverified.' },
];
