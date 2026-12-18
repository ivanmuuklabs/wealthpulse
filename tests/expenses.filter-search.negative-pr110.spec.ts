import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative counterparts to tests/expenses.filter-search.happy.spec.ts (PR #110).
 * They differ from tests/expenses.filter-search.negative.spec.ts by asserting row-level
 * absence under other category filters, and that rejected/no-match flows leave no residue
 * once the search or filter is cleared.
 * Not executed when written; uses only existing ExpensesPage members and SEED.
 */
test.describe('Expenses — negative: postings, filters and search leave no residue', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if a Food posting shows up as a row under the Housing filter.
  test('a posted Food expense is not listed under the Housing filter', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '40.00', category: 'Food' });

    await expenses.categoryFilter.selectOption('Housing');

    await expect(expenses.rows).toHaveCount(SEED.byCategory.Housing.count);
    await expect(expenses.rowByDescription('Team lunch')).toHaveCount(0);
  });

  // Fails if a Food posting leaks into another category's rows or subtotal (Transport).
  test('a posted Food expense is not listed under the Transport filter', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '40.00', category: 'Food' });

    await expenses.categoryFilter.selectOption('Transport');

    await expect(expenses.rows).toHaveCount(SEED.byCategory.Transport.count);
    await expect(expenses.rowByDescription('Team lunch')).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Transport.total)}`);
  });

  // Fails if a save rejected for an empty amount becomes searchable by its description.
  test('a rejected save with an empty amount is not found by description search', async () => {
    await expenses.addExpense({ description: 'Team lunch', amount: '', category: 'Food' });

    await expenses.searchInput.fill('team lunch');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if a no-match search followed by clearing leaves phantom/missing rows or a wrong total.
  test('clearing a no-match search restores exactly the seeded ledger', async () => {
    await expenses.searchInput.fill('zzz-no-such-transaction');
    await expect(expenses.emptyState).toBeVisible();

    await expenses.searchInput.fill('');

    await expect(expenses.emptyState).toBeHidden();
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  // Fails if a rejected save under a filter adds a row once the filter returns to All.
  test('a rejected save under the Housing filter adds nothing after returning to All', async () => {
    await expenses.categoryFilter.selectOption('Housing');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Housing.count);

    await expenses.addExpense({ description: '', amount: '40.00', category: 'Food' });
    await expenses.categoryFilter.selectOption('All');

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
