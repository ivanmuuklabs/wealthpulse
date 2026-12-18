import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative tests derived from the PR #139 datasets (expensesSortStateScenarios.ts):
 * literal (non-regex) search, the hard-coded 2026 month filter, and sorting
 * inside a category filter. Not executed when written; uses only existing
 * ExpensesPage members and SEED.
 */
test.describe('Expenses — negative: literal search, year boundary, sort within filter', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if "*" is treated as a regex wildcard and matches seeded rows.
  test('searching for "*" does not act as a wildcard and shows the empty state', async () => {
    await expenses.searchInput.fill('*');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if an unbalanced "(" is compiled as a regex and breaks the table.
  test('searching for an unbalanced "(" does not break the table and matches nothing', async () => {
    await expenses.searchInput.fill('(');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.searchInput).toBeVisible();
  });

  // Fails if "*" starts matching a row that merely contains other special characters.
  test('"*" still matches nothing after posting a description with "." and "("', async () => {
    await expenses.addExpense({ description: 'Mr. Smith (consulting)', amount: '20', category: 'Food' });
    await expect(expenses.rowByDescription('Mr. Smith (consulting)')).toHaveCount(1);

    await expenses.searchInput.fill('*');

    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
  });

  // Fails if the month filter ignores the year and lists a March 2025 row in March.
  test('an expense dated March 2025 does not appear in the March view', async () => {
    await expenses.addExpense({ description: 'Mar 2025', amount: '10', date: '2025-03-15' });

    await expect(expenses.rowByDescription('Mar 2025')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  // Fails if sorting by Amount leaks rows from other categories into an active filter.
  test('sorting by Amount inside the Food filter does not reveal other categories', async () => {
    await expenses.categoryFilter.selectOption('Food');
    await expenses.sortBy('Amount');

    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.categoryCells.filter({ hasNotText: 'Food' })).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
  });
});
