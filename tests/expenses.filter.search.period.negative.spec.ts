import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative paths for category filter, search and period selection combined.
 * Seed: Netflix = 2 rows, all under Subscriptions, present in every month.
 */
test.describe('Expenses — filter + search + period negative cases (seeded ledger)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('search with no match shows the empty state and no rows', async () => {
    await expenses.searchInput.fill('zzz-no-such-merchant');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  test('category and search that never co-occur (Housing + netflix) show the empty state', async () => {
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill('netflix');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  test('an empty result stays empty after changing the period', async () => {
    await expenses.categoryFilter.selectOption('Food');
    await expenses.searchInput.fill('netflix');
    await expect(expenses.emptyState).toBeVisible();

    await expenses.selectMonth('Feb');

    // Period change must not resurrect rows that the filter + search exclude
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  test('regex metacharacters in search are treated as plain text and match nothing', async () => {
    await expenses.searchInput.fill('netflix.*');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  test('clearing a non-matching search restores the category-filtered rows', async () => {
    await expenses.categoryFilter.selectOption('Subscriptions');
    await expenses.searchInput.fill('zzz-no-such-merchant');
    await expect(expenses.emptyState).toBeVisible();

    await expenses.searchInput.fill('');

    await expect(expenses.rows).toHaveCount(SEED.byCategory.Subscriptions.count);
    await expect(expenses.emptyState).toBeHidden();
  });
});
