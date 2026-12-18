import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative paths: category filter + search combinations that must match nothing
 * on the seeded ledger (AND semantics). Each asserts the empty state, the zero
 * count and the $0.00 footer total, so a regression to OR semantics or a stale
 * total would fail it.
 */
test.describe('Expenses — filter + search negative cases (seeded ledger)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a vendor from another category under Housing shows the empty state', async () => {
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill('Netflix');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('another category name under a Food filter shows the empty state', async () => {
    await expenses.categoryFilter.selectOption('Food');
    await expenses.searchInput.fill('Housing');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('searching Rent under Utilities returns nothing', async () => {
    await expenses.categoryFilter.selectOption('Utilities');
    await expenses.searchInput.fill('Rent');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a no-hit search under a category leaves a zero total, not the category subtotal', async () => {
    await expenses.categoryFilter.selectOption('Subscriptions');
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Subscriptions.total)}`);

    await expenses.searchInput.fill('zzz-no-such-vendor');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('an empty combined result recovers when the category filter is corrected', async () => {
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill('Netflix');
    await expect(expenses.emptyState).toBeVisible();

    // Netflix lines are seeded under Subscriptions (2 rows, $16 per the existing search spec)
    await expenses.categoryFilter.selectOption('Subscriptions');
    await expect(expenses.rows).toHaveCount(2);
    await expect(expenses.total).toHaveText(`Total: ${usd(16)}`);
    await expect(expenses.emptyState).toBeHidden();
  });
});
