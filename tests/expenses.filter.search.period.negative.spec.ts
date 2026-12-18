import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative paths for category filter + search + period together (PR #193 scenarios:
 * conflicting filter/search and no-hit search, in every month). Every seeded month
 * holds the same 15 lines, so an empty combination must stay empty in each month.
 * Not executed at authoring time.
 */
test.describe('Expenses — filter + search + period negative cases (seeded ledger)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a conflicting filter/search stays empty after switching to Feb', async () => {
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill('Netflix');
    await expect(expenses.emptyState).toBeVisible();

    await expenses.selectMonth('Feb');

    // Fails if a period change drops the filter/search or shows another month's lines
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('another category name under Food stays empty in Mar', async () => {
    await expenses.selectMonth('Mar');
    await expenses.categoryFilter.selectOption('Food');
    await expenses.searchInput.fill('Housing');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a no-hit search keeps a zero total across Jan, Feb and Mar', async () => {
    await expenses.searchInput.fill('zzz-no-such-vendor');
    await expect(expenses.emptyState).toBeVisible();

    for (const month of ['Feb', 'Mar', 'Jan'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.rows).toHaveCount(0);
      await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    }
  });

  test('searching Rent under Subscriptions returns nothing in Feb', async () => {
    await expenses.selectMonth('Feb');
    await expenses.categoryFilter.selectOption('Subscriptions');
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Subscriptions.total)}`);

    await expenses.searchInput.fill('Rent');

    // Zero, not the Subscriptions subtotal and not the Rent line (OR semantics would show rows)
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('an empty combined result in Feb recovers when the category filter is corrected', async () => {
    await expenses.selectMonth('Feb');
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill('Netflix');
    await expect(expenses.emptyState).toBeVisible();

    await expenses.categoryFilter.selectOption('Subscriptions');

    await expect(expenses.rows).toHaveCount(2);
    await expect(expenses.dateCells).toHaveText([/^2026-02-/, /^2026-02-/]);
    await expect(expenses.total).toHaveText(`Total: ${usd(16)}`);
    await expect(expenses.emptyState).toBeHidden();
  });
});
