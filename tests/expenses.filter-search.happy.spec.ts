import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Happy-path counterparts to tests/expenses.filter-search.negative.spec.ts (PR #96).
 * Complements tests/expenses.happy-extra.spec.ts, which covers a posting under its own
 * category filter; these cover the unfiltered search and filter-reset flows.
 * Not executed when written; uses only existing ExpensesPage members and SEED.
 */
test.describe('Expenses — happy: posting found by search and restored by clearing filters', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if a posted expense is not searchable across the whole (unfiltered) ledger.
  test('a posted expense is found by search with no category filter', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '40.00', category: 'Food' });

    await expenses.searchInput.fill('team lunch');

    await expect(expenses.rows).toHaveCount(1);
    await expect(expenses.rowByDescription('Team lunch')).toHaveCount(1);
    await expect(expenses.transactionCount).toHaveText('1 transaction');
    await expect(expenses.total).toHaveText(`Total: ${usd(40)}`);
  });

  // Fails if a posting is lost, or the total drifts, when the category filter returns to All.
  test('returning the filter to All keeps the posted expense in the full ledger', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '40.00', category: 'Food' });

    await expenses.categoryFilter.selectOption('Housing');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Housing.count);
    await expenses.categoryFilter.selectOption('All');

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
    await expect(expenses.rowByDescription('Team lunch')).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth + 40)}`);
  });

  // Fails if clearing the search does not restore the ledger including the new posting.
  test('clearing the search restores the ledger including the posted expense', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '40.00', category: 'Food' });

    await expenses.searchInput.fill('team lunch');
    await expect(expenses.rows).toHaveCount(1);
    await expenses.searchInput.fill('');

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth + 40)}`);
  });
});
