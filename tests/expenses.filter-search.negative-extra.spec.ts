import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_SEARCH_NEGATIVE_EXTRA_SCENARIOS } from './data/expensesFilterSearchExtra';

/**
 * Negative tests consuming FILTER_SEARCH_NEGATIVE_EXTRA_SCENARIOS (PR #157).
 * Each one checks that a valid posting does NOT show up where it must not
 * (another category filter, a non-matching search, another month).
 * Not executed when written.
 */
const scenario = (id: string) => {
  const s = FILTER_SEARCH_NEGATIVE_EXTRA_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — extra negative filter and search scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('several posted Food lines stay out of the Transport filter', async () => {
    const s = scenario('neg-two-food-under-transport');
    for (const input of s.inputs) await expenses.addExpense(input);

    await expenses.categoryFilter.selectOption(s.filterCategory);

    for (const input of s.inputs) {
      await expect(expenses.rowByDescription(input.description)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal!)}`);
  });

  test('a large Housing posting does not inflate the Shopping filter total', async () => {
    const s = scenario('neg-large-housing-hidden-in-shopping');
    await expenses.addExpense(s.inputs[0]);

    await expenses.categoryFilter.selectOption(s.filterCategory);

    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal!)}`);
  });

  test('a description naming another category does not match under the Utilities filter', async () => {
    const s = scenario('neg-description-names-other-category');
    await expenses.addExpense(s.inputs[0]);

    await expenses.categoryFilter.selectOption(s.filterCategory);
    await expenses.searchInput.fill(s.searchTerm!);

    // The category field decides the filter, not the words in the description.
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.expectedRows);
  });

  test('a Shopping line dated in February is not shown in the March Shopping filter', async () => {
    const s = scenario('neg-other-month-not-in-own-filter');
    await expenses.addExpense(s.inputs[0]);

    await expenses.categoryFilter.selectOption(s.filterCategory);

    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal!)}`);
  });

  test('a Health line dated outside Jan-Mar does not change the Health filter', async () => {
    const s = scenario('neg-out-of-range-date-in-own-filter');
    await expenses.addExpense(s.inputs[0]);

    await expenses.categoryFilter.selectOption(s.filterCategory);

    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal!)}`);
  });
});
