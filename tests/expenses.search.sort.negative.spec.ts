import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative paths for the search / period / combined-filter flows covered by PR #103.
 * Basis: search is a plain substring match on description | category | date,
 * applied on top of the selected month and category (see the dataset header comments).
 * Not executed when generated: verify in CI.
 */
test.describe('Expenses — search/period/combined-filter negatives', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if search starts treating the query as a RegExp ("a.b" would then match "a+b"? no, but "." would be a wildcard).
  test('regex metacharacters are not wildcards: "a.b" does not match "a+b"', async () => {
    await expenses.addExpense({ description: 'Invoice a+b', amount: '10' });
    await expenses.searchInput.fill('a.b');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if alternation syntax is interpreted instead of matched literally.
  test('regex alternation "rent|netflix" matches nothing', async () => {
    await expenses.searchInput.fill('rent|netflix');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  // Fails if search ignores the selected period and leaks a line from another month.
  test('search does not find a line that belongs to another month', async () => {
    await expenses.addExpense({ description: 'Jan only secret', amount: '40', date: '2026-01-15', category: 'Food' });
    await expenses.selectMonth('Mar');
    await expenses.searchInput.fill('Jan only secret');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if the category filter is dropped when a search is active (AND becomes OR).
  test('category filter + search for a line of another category is empty', async () => {
    await expenses.addExpense({ description: 'Zeta Consulting', amount: '77.77', category: 'Utilities' });
    await expenses.categoryFilter.selectOption('Food');
    await expenses.searchInput.fill('zeta');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if an invalid (empty description) add slips through while a search is active.
  test('empty description is rejected while a search is active: results unchanged', async () => {
    await expenses.searchInput.fill('Rent');
    await expect(expenses.rows).toHaveCount(1);
    await expenses.addExpense({ description: '', amount: '25' });
    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.rows).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(1200)}`);
  });
});
