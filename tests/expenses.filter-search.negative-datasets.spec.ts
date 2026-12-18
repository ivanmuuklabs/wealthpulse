import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  SEED_SEARCH_SCENARIOS,
  POSTED_SEARCH_SCENARIOS,
  REJECTED_SAVE_SCENARIOS,
} from './data/expensesFilterSearchScenarios';

/**
 * Negative paths for combined category filter + search, using the datasets from PR #116.
 * Expected values are the dataset's hand-computed numbers; not executed when written.
 */
const seedScenario = (id: string) => {
  const s = SEED_SEARCH_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Missing seed scenario ${id}`);
  return s;
};
const postedScenario = (id: string) => {
  const s = POSTED_SEARCH_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Missing posted scenario ${id}`);
  return s;
};

test.describe('Expenses — negative (datasets): filter and search combined', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if an unknown query stops showing the empty state or leaves a non-zero total.
  test('search with unknown text shows the empty state and zero total', async () => {
    const s = seedScenario('srch-no-match');
    await expenses.searchInput.fill(s.search);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Fails if the category filter and search are OR-ed instead of intersected.
  test('category filter and search for another category return nothing', async () => {
    const s = seedScenario('srch-filter-conflict');
    await expenses.categoryFilter.selectOption(s.categoryFilter);
    await expenses.searchInput.fill(s.search);

    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Fails if search starts matching the amount column.
  test('searching an amount value does not match any row', async () => {
    const s = seedScenario('srch-amount-not-searched');
    await expenses.searchInput.fill(s.search);

    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
  });

  // Fails if an expense dated in another month leaks into the March view.
  test('expense posted in another month is not found in the March view', async () => {
    const s = postedScenario('post-other-month');
    await expenses.addExpense(s.post!);
    await expenses.searchInput.fill(s.search);

    await expect(expenses.rows).toHaveCount(s.expectedCount);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Fails if saving with an empty amount adds a row or changes the filtered subtotal.
  test('saving with an empty amount is rejected and the Food subtotal is unchanged', async () => {
    const s = REJECTED_SAVE_SCENARIOS.find((x) => x.id === 'rej-empty-amount-food-filter')!;
    await expenses.addExpense(s.input);
    await expenses.categoryFilter.selectOption(s.categoryFilter);

    await expect(expenses.rows).toHaveCount(s.expectedCount);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
    await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
  });
});
