import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Additional Expenses datasets generated after PR #95. Data only: no spec
 * consumes this file yet. Complements expensesScenarios.ts and
 * expensesFilterScenarios.ts. Not executed or type-checked.
 *
 * Basis: tests/helpers/expensesSetup.ts documents that with Math.random stubbed
 * to 0 every month (Jan/Feb/Mar) holds the same 15 lines / $1,382.00. The
 * existing spec tests/expenses.search.filter.spec.ts asserts the category filter
 * persists across a period change (Housing, Feb) and that search matches
 * description, category and date text.
 */

export type PeriodMonth = 'Jan' | 'Feb' | 'Mar';

export interface PeriodCategoryScenario {
  id: string;
  purpose: string;
  month: PeriodMonth;
  category: ExpenseCategory;
  expectedRows: number;
  expectedTotal: number;
  /** Date prefix every visible row must start with (dateCells). */
  datePrefix: string;
}

const MONTH_PREFIX: Record<PeriodMonth, string> = {
  Jan: '2026-01-',
  Feb: '2026-02-',
  Mar: '2026-03-',
};

const COUNTS: Record<ExpenseCategory, number> = {
  Housing: 1, Food: 2, Transport: 2, Entertainment: 2,
  Health: 2, Utilities: 2, Shopping: 2, Subscriptions: 2,
};

/**
 * Month x category matrix on the seeded ledger: filter then switch period (or
 * the reverse) must give the same per-category subtotal in every month.
 * Expected values derive from BASELINE.seededByCategory and the seed's line counts.
 */
export const PERIOD_CATEGORY_SCENARIOS: PeriodCategoryScenario[] = (
  ['Jan', 'Feb', 'Mar'] as PeriodMonth[]
).flatMap((month) =>
  (Object.keys(BASELINE.seededByCategory) as ExpenseCategory[]).map(
    (category): PeriodCategoryScenario => ({
      id: `pc-${month.toLowerCase()}-${category.toLowerCase()}`,
      purpose: `${category} subtotal in ${month} equals the seeded per-month figure`,
      month,
      category,
      expectedRows: COUNTS[category],
      expectedTotal: BASELINE.seededByCategory[category],
      datePrefix: MONTH_PREFIX[month],
    }),
  ),
);

export interface FilterAfterAddScenario {
  id: string;
  purpose: string;
  /** Line added in Mar through the form before slicing the ledger. */
  added: ExpenseInput;
  category: ExpenseCategory | 'All';
  search: string;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

/**
 * A newly added line must show up in the category filter / search slices and
 * move their footer totals. Derived from the seeded figures plus the added
 * amount (seeded Food = 16 / 2 lines, Health = 30 / 2 lines, Housing = 1200 / 1).
 */
export const FILTER_AFTER_ADD_SCENARIOS: FilterAfterAddScenario[] = [
  {
    id: 'faa-food-subtotal',
    purpose: 'category subtotal includes the new line',
    added: { description: 'Late invoice', amount: '5', category: 'Food', date: '2026-03-28' },
    category: 'Food', search: '', expectedRows: 3, expectedTotal: 21,
  },
  {
    id: 'faa-food-search-new-line',
    purpose: 'Food + description of the new line -> only that line',
    added: { description: 'Late invoice', amount: '5', category: 'Food', date: '2026-03-28' },
    category: 'Food', search: 'late invoice', expectedRows: 1, expectedTotal: 5,
  },
  {
    id: 'faa-housing-excludes-other-category',
    purpose: 'new Food line must not leak into the Housing subtotal',
    added: { description: 'Late invoice', amount: '5', category: 'Food', date: '2026-03-28' },
    category: 'Housing', search: '', expectedRows: 1, expectedTotal: BASELINE.seededByCategory.Housing,
  },
  {
    id: 'faa-all-category-text-collision',
    purpose: 'description equal to a category name: All + "health" matches 2 seeded Health lines and the new Food line',
    added: { description: 'Health', amount: '11', category: 'Food' },
    category: 'All', search: 'health', expectedRows: 3, expectedTotal: 41,
    note: 'Search matches description and category (existing spec); the date defaults to the form default.',
  },
  {
    id: 'faa-food-text-collision',
    purpose: 'Food + "health" returns only the Food line whose description is Health',
    added: { description: 'Health', amount: '11', category: 'Food' },
    category: 'Food', search: 'health', expectedRows: 1, expectedTotal: 11,
  },
  {
    id: 'faa-total-after-add-all',
    purpose: 'unfiltered ledger total moves by exactly the added amount',
    added: { description: 'Float probe', amount: '0.10', category: 'Food', date: '2026-03-28' },
    category: 'All', search: '', expectedRows: BASELINE.count + 1, expectedTotal: BASELINE.total + 0.1,
    note: 'Float-sum trap: compare via usd() formatting, not raw numbers.',
  },
];
