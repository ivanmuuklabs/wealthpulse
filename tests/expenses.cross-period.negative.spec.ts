import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative tests for the cross-period scenarios introduced in PR #204
 * (tests/data/expensesFilterSearchCrossPeriodScenarios.ts): postings dated in one
 * period must NOT leak into another period, category filter or ledger total.
 * Written from the documented semantics (month filter, then category, then search);
 * not executed when written.
 */
test.describe('Expenses — negative: cross-period filter and search', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if a February-dated posting is shown in the January view.
  test('a February posting is not found when searching in the Jan view', async () => {
    await expenses.addExpense({ description: 'Feb only', amount: '25', category: 'Food', date: '2026-02-10' });

    await expenses.selectMonth('Jan');
    await expenses.searchInput.fill('feb only');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if a January-dated posting is shown in the March view.
  test('a Jan 31 posting is not found when searching in the Mar view', async () => {
    await expenses.addExpense({ description: 'Jan 31 fuel', amount: '10', category: 'Transport', date: '2026-01-31' });

    await expenses.selectMonth('Mar');
    await expenses.searchInput.fill('jan 31');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription('Jan 31 fuel')).toHaveCount(0);
  });

  // Fails if an out-of-period posting is counted in the March Food subtotal.
  test('a February Food posting does not change the March Food subtotal', async () => {
    await expenses.addExpense({ description: 'Feb only', amount: '25', category: 'Food', date: '2026-02-10' });

    await expenses.selectMonth('Mar');
    await expenses.categoryFilter.selectOption('Food');

    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
  });

  // Fails if the category filter is ignored for a posting in a non-March period.
  test('a Jan Transport posting is hidden by the Food filter in the Jan view', async () => {
    await expenses.addExpense({ description: 'Jan 31 fuel', amount: '10', category: 'Transport', date: '2026-01-31' });

    await expenses.selectMonth('Jan');
    await expenses.categoryFilter.selectOption('Food');
    await expenses.searchInput.fill('jan 31');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription('Jan 31 fuel')).toHaveCount(0);
  });

  // Fails if a rejected save (empty amount) still changes the February ledger.
  test('a rejected save in the Feb view leaves the February count and total unchanged', async () => {
    await expenses.selectMonth('Feb');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);

    await expenses.addExpense({ description: 'Feb rejected', amount: '', category: 'Food', date: '2026-02-10' });

    await expect(expenses.rowByDescription('Feb rejected')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
