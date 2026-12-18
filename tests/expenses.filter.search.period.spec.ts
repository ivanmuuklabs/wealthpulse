import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Happy path: category filter, search and period selection applied together.
 * Existing specs cover each pair separately; these cover all three at once.
 * Expected values come from the seed (see expensesSetup.ts) and the existing
 * search spec (Netflix = 2 rows / $16, all under Subscriptions).
 */
test.describe('Expenses — filter + search + period (seeded ledger)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('changing the period keeps the category filter and search applied', async () => {
    await expenses.categoryFilter.selectOption('Subscriptions');
    await expenses.searchInput.fill('netflix');
    await expect(expenses.rows).toHaveCount(2);
    await expect(expenses.total).toHaveText(`Total: ${usd(16)}`);

    await expenses.selectMonth('Feb');

    // Still narrowed, now to February lines only
    await expect(expenses.rows).toHaveCount(2);
    await expect(expenses.dateCells).toHaveText([/^2026-02-/, /^2026-02-/]);
    await expect(expenses.total).toHaveText(`Total: ${usd(16)}`);
  });

  test('resetting the category to All keeps the search applied', async () => {
    await expenses.categoryFilter.selectOption('Subscriptions');
    await expenses.searchInput.fill('netflix');
    await expect(expenses.rows).toHaveCount(2);

    await expenses.categoryFilter.selectOption('All');

    // Search alone still yields the same Netflix lines, not the full ledger
    await expect(expenses.rows).toHaveCount(2);
    await expect(expenses.total).toHaveText(`Total: ${usd(16)}`);
  });
});
