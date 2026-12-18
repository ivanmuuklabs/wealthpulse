import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { INVALID_INPUT_SCENARIOS, BASELINE } from './data/expensesScenarios';

/**
 * Negative tests for slices that must be empty, and for sorting/rejected input
 * interplay (the area described by tests/data/expensesSortScenarios.ts, PR #168).
 * Seed: Math.random stubbed to 0 (see helpers/expensesSetup.ts).
 */
test.describe('Expenses - negative sort/filter scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if the filter and search are OR-ed instead of AND-ed.
  test('Housing filter combined with a "netflix" search yields no rows', async () => {
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill('netflix');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Search also matches the category field; "health" must not match Subscriptions rows.
  test('Subscriptions filter combined with a "health" search yields no rows', async () => {
    await expenses.categoryFilter.selectOption('Subscriptions');
    await expenses.searchInput.fill('health');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if sorting resurrects rows outside the filtered slice.
  test('sorting a slice with no matches keeps the empty state', async () => {
    await expenses.searchInput.fill('zzz-no-such-transaction');
    await expenses.sortBy('Amount');
    await expenses.sortBy('Amount');
    await expenses.sortBy('Category');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Search state is local to the tab (per the PR #168 dataset notes): switching month keeps it.
  test('a no-match search stays empty after switching the period', async () => {
    await expenses.searchInput.fill('zzz-no-such-transaction');
    await expect(expenses.emptyState).toBeVisible();

    await expenses.selectMonth('Feb');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // A rejected (empty-amount) submission must not alter an active sort.
  test('a rejected empty-amount submission leaves the Amount sort unchanged', async () => {
    const { input } = INVALID_INPUT_SCENARIOS.find((s) => s.id === 'inv-empty-amount')!;
    await expenses.sortBy('Amount');
    await expect(expenses.amountCells.first()).toContainText('1,200.00');

    await expenses.addExpense(input);

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.rowByDescription(input.description)).toHaveCount(0);
    await expect(expenses.categoryCells.first()).toHaveText('Housing');
    expect(BASELINE.seededByCategory.Housing).toBe(1200);
  });
});
