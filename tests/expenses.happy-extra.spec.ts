import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Happy-path counterparts to tests/expenses.negative-extra.spec.ts (PR #83):
 * a valid posting must be visible, filterable and searchable together.
 * Not executed when written; assertions reuse behaviour already asserted in
 * expenses.add.spec.ts and expenses.search.filter.spec.ts.
 */
test.describe('Expenses — valid posting combined with filter and search', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a valid expense shows under its category filter and moves that subtotal', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '40.00', category: 'Food' });

    await expenses.categoryFilter.selectOption('Food');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count + 1);
    await expect(expenses.rowByDescription('Team lunch')).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total + 40)}`);
  });

  test('a valid expense is found by search within its category filter', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '40.00', category: 'Food' });

    await expenses.categoryFilter.selectOption('Food');
    await expenses.searchInput.fill('team lunch');

    await expect(expenses.rows).toHaveCount(1);
    await expect(expenses.rowByDescription('Team lunch')).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(40)}`);
  });

  test('a valid expense is hidden by a different category filter', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '40.00', category: 'Food' });

    await expenses.categoryFilter.selectOption('Housing');
    await expect(expenses.rowByDescription('Team lunch')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Housing.count);
  });
});
