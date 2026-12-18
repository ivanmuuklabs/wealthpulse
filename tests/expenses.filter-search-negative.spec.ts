import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative paths around the filter + search + add flows covered by PR #115.
 * Expected behaviour is derived from ExpensesTab in src/App.jsx:
 *  - handleAdd returns early when description or amount is empty
 *  - the ledger only shows lines whose date starts with the selected month (2026-03)
 *  - an empty result renders "No transactions found", "0 transactions" and "Total: $0.00"
 * Not executed when written.
 */
test.describe('Expenses — negative filter, search and add paths', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('posted line is not found by search when another category filter is active', async () => {
    await expenses.addExpense({ description: 'Gym pass', amount: '25.00', category: 'Health' });
    await expenses.categoryFilter.selectOption('Subscriptions');
    await expenses.searchInput.fill('gym pass');

    // Fails if the category filter stops constraining search results.
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('search for a term that exists nowhere shows the empty state under a category filter', async () => {
    await expenses.categoryFilter.selectOption('Food');
    await expenses.searchInput.fill('zzz-no-such-expense');

    // Fails if stale rows remain or the empty state is not rendered.
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  test('saving with an empty description does not post a line', async () => {
    await expenses.addExpense({ description: '', amount: '25', category: 'Food' });

    // Form stays open and the ledger is unchanged.
    // Fails if handleAdd stops validating the description.
    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('saving with an empty amount does not post a line', async () => {
    await expenses.addExpense({ description: 'No amount probe', amount: '', category: 'Food' });

    // Fails if handleAdd stops validating the amount.
    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.rowByDescription('No amount probe')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a line dated outside the selected month does not appear in the March ledger', async () => {
    await expenses.addExpense({
      description: 'April probe',
      amount: '10',
      category: 'Food',
      date: '2026-04-01',
    });

    // The form closes (line is accepted) but the March ledger must not change.
    // Fails if the month filter starts including out-of-period lines.
    await expect(expenses.descriptionInput).toBeHidden();
    await expect(expenses.rowByDescription('April probe')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
