import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';
import { PeriodMonth } from './expensesPeriodFilterScenarios';

/**
 * Expenses datasets generated after PR #165. Data only: no spec consumes this
 * file yet. Not executed or type-checked.
 *
 * Extends the negative filter-after-add tests (tests/expenses.filter-after-add.negative.spec.ts)
 * to the remaining categories and months, using the seeded ledger
 * (Math.random stubbed to 0; 15 lines / $1,382.00 per month; see
 * tests/helpers/expensesSetup.ts and BASELINE).
 *
 * Assumption (unverified in the running app, same as PR #165 test 5): a line
 * added while a month is selected belongs to that month only.
 */

const CATEGORIES = Object.keys(BASELINE.seededByCategory) as ExpenseCategory[];

const SEED_COUNT: Record<ExpenseCategory, number> = {
  Housing: 1, Food: 2, Transport: 2, Entertainment: 2,
  Health: 2, Utilities: 2, Shopping: 2, Subscriptions: 2,
};

export interface CategoryLeakScenario {
  id: string;
  purpose: string;
  /** Line added in Mar. */
  added: ExpenseInput & { category: ExpenseCategory };
  /** Category filter applied afterwards; differs from added.category. */
  filterCategory: ExpenseCategory;
  /** The added description must not be visible; slice equals the seed. */
  expectedRows: number;
  expectedTotal: number;
}

/**
 * A line added to category A must not appear in the slice of category B.
 * Each category is paired with the next one (wrap-around) so every category
 * is checked as both source and target.
 */
export const CATEGORY_LEAK_SCENARIOS: CategoryLeakScenario[] = CATEGORIES.map((category, i) => {
  const filterCategory = CATEGORIES[(i + 1) % CATEGORIES.length];
  return {
    id: `leak-${category.toLowerCase()}-not-in-${filterCategory.toLowerCase()}`,
    purpose: `new ${category} line must not leak into the ${filterCategory} subtotal`,
    added: { description: `Leak probe ${category}`, amount: '7', category, date: '2026-03-20' },
    filterCategory,
    expectedRows: SEED_COUNT[filterCategory],
    expectedTotal: BASELINE.seededByCategory[filterCategory],
  };
});

export interface RejectedAddScenario {
  id: string;
  purpose: string;
  input: ExpenseInput;
  /** Slice that must stay unchanged after the rejected add. */
  category: ExpenseCategory | 'All';
  search: string;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

/**
 * Rejected adds (empty description / empty amount are rejected per
 * INVALID_INPUT_SCENARIOS) must leave any slice unchanged.
 * Whitespace-only/negative/zero are excluded: the app currently posts them.
 */
export const REJECTED_ADD_SCENARIOS: RejectedAddScenario[] = [
  ...CATEGORIES.map((category): RejectedAddScenario => ({
    id: `rej-empty-desc-${category.toLowerCase()}`,
    purpose: `empty description leaves the ${category} slice unchanged`,
    input: { description: '', amount: '5', category, date: '2026-03-28' },
    category,
    search: '',
    expectedRows: SEED_COUNT[category],
    expectedTotal: BASELINE.seededByCategory[category],
  })),
  ...CATEGORIES.map((category): RejectedAddScenario => ({
    id: `rej-empty-amount-${category.toLowerCase()}`,
    purpose: `empty amount leaves the ${category} slice unchanged`,
    input: { description: `No amount ${category}`, amount: '', category, date: '2026-03-28' },
    category,
    search: '',
    expectedRows: SEED_COUNT[category],
    expectedTotal: BASELINE.seededByCategory[category],
  })),
  {
    id: 'rej-empty-both-all',
    purpose: 'empty description and amount leave the unfiltered ledger unchanged',
    input: { description: '', amount: '' },
    category: 'All',
    search: '',
    expectedRows: BASELINE.count,
    expectedTotal: BASELINE.total,
  },
];

export interface PeriodIsolationScenario {
  id: string;
  purpose: string;
  addInMonth: PeriodMonth;
  added: ExpenseInput;
  /** Months that must NOT show the line and keep the seeded totals. */
  absentIn: PeriodMonth[];
  note?: string;
}

/** A line added while one month is selected must not appear in the other months. */
export const PERIOD_ISOLATION_SCENARIOS: PeriodIsolationScenario[] = [
  {
    id: 'iso-jan-add', purpose: 'line added in Jan is absent in Feb and Mar',
    addInMonth: 'Jan', added: { description: 'Jan only', amount: '9', category: 'Food', date: '2026-01-15' },
    absentIn: ['Feb', 'Mar'],
  },
  {
    id: 'iso-feb-add', purpose: 'line added in Feb is absent in Jan and Mar',
    addInMonth: 'Feb', added: { description: 'Feb only', amount: '9', category: 'Food', date: '2026-02-15' },
    absentIn: ['Jan', 'Mar'],
  },
  {
    id: 'iso-mar-add', purpose: 'line added in Mar is absent in Jan and Feb',
    addInMonth: 'Mar', added: { description: 'Mar only', amount: '9', category: 'Food', date: '2026-03-15' },
    absentIn: ['Jan', 'Feb'],
  },
  {
    id: 'iso-mismatched-date', purpose: 'Feb selected but line dated in Mar: characterization of which month shows it',
    addInMonth: 'Feb', added: { description: 'Date mismatch', amount: '9', category: 'Food', date: '2026-03-15' },
    absentIn: [],
    note: 'Unverified: whether the month is taken from the selected period or the date field. Do not assert absentIn until confirmed.',
  },
];

export interface SearchNoMatchScenario {
  id: string;
  purpose: string;
  added: ExpenseInput;
  search: string;
  expectedRows: number;
  expectedTotalText: string;
}

/** Searches that must return the empty state even after an add. */
export const SEARCH_NO_MATCH_SCENARIOS: SearchNoMatchScenario[] = [
  {
    id: 'nm-unrelated-term', purpose: 'term matching no description/category/date stays empty after an add',
    added: { description: 'Late invoice', amount: '5', category: 'Food', date: '2026-03-28' },
    search: 'zzz-no-match', expectedRows: 0, expectedTotalText: '$0.00',
  },
  {
    id: 'nm-trailing-space', purpose: 'search with trailing space after the added description',
    added: { description: 'Late invoice', amount: '5', category: 'Food', date: '2026-03-28' },
    search: 'late invoice ', expectedRows: 0, expectedTotalText: '$0.00',
    note: undefined,
  } as SearchNoMatchScenario,
];
