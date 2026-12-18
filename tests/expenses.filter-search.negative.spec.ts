import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative counterparts to tests/expenses.happy-extra.spec.ts (PR #87):
 * a posting, a rejected posting or a search must NOT leak into the wrong
 * category filter, subtotal or search result.
 * Not executed when written; uses only existing ExpensesPage members and SEED.
 */
test.describe('Expenses — negative: filter and search combined with postings', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if a Food expense is counted in another category's subtotal.
  test('a Food expense does not change the Housing subtotal', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '40.00', category: 'Food' });

    await expenses.categoryFilter.selectOption('Housing');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Housing.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Housing.total)}`);
  });

  // Fails if the search matches the description of a row hidden by the category filter.
  test('searching for a valid expense under a different category filter shows the empty state', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '40.00', category: 'Food' });

    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill('team lunch');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if search degrades to a loose/partial-word match on unrelated text.
  test('a search for a different description does not return the posted expense', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '40.00', category: 'Food' });

    await expenses.categoryFilter.selectOption('Food');
    await expenses.searchInput.fill('team dinner');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription('Team lunch')).toHaveCount(0);
  });

  // Fails if a rejected save (empty amount) still adds a row under the active filter.
  test('a rejected save under a category filter leaves that subtotal unchanged', async () => {
    await expenses.categoryFilter.selectOption('Food');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);

    await expenses.addExpense({ description: 'Team lunch', amount: '', category: 'Food' });

    await expect(expenses.rowByDescription('Team lunch')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
  });

  // Fails if a rejected save (empty description) becomes searchable or alters the ledger.
  test('a rejected save with an empty description is not found by search', async () => {
    await expenses.addExpense({ description: '', amount: '40.00', category: 'Food' });
    await expenses.searchInput.fill('40');

    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
  });
});
