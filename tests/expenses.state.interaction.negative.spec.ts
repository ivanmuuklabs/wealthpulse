import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_SEED } from './data/expensesStateInteractionScenarios';

/**
 * Negative paths for the state-interaction behaviours covered in
 * expenses.state.interaction.spec.ts: invalid or non-matching input must not
 * disturb the active search / category filter / sort state or the ledger.
 * Only unique "QA-" rows are asserted (seeded rows are shared across months).
 */
test.describe('Expenses — state interaction negative paths', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    for (const row of FILTER_SEED) {
      await expenses.addExpense(row);
    }
    await expenses.searchInput.fill('QA-');
    await expect(expenses.rows).toHaveCount(FILTER_SEED.length);
  });

  // Regression caught: a rejected save clears/reset the search or posts a row.
  test('saving an empty form under an active search posts nothing and keeps the search', async () => {
    await expenses.openForm();
    await expenses.saveButton.click();

    await expect(expenses.descriptionInput).toBeVisible(); // form stays open
    await expect(expenses.searchInput).toHaveValue('QA-');
    await expect(expenses.rows).toHaveCount(FILTER_SEED.length);
  });

  // Regression caught: an invalid save resets the category filter or leaks a row.
  test('a description-only save under a Food filter is rejected and keeps the filter', async () => {
    await expenses.categoryFilter.selectOption('Food');
    await expect(expenses.rows).toHaveCount(2); // QA-Alpha, QA-Gamma per dataset

    await expenses.openForm();
    await expenses.descriptionInput.fill('QA-NoAmount');
    await expenses.saveButton.click();

    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.categoryFilter).toHaveValue('Food');
    await expect(expenses.rowByDescription('QA-NoAmount')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(2);
  });

  // Regression caught: a rejected save resets the sort column/direction.
  test('an amount-only save is rejected and keeps the Amount sort order', async () => {
    await expenses.sortBy('Amount'); // new column starts desc
    await expect(expenses.rows.first().locator('td').nth(1)).toHaveText('QA-Beta');

    await expenses.openForm();
    await expenses.amountInput.fill('25');
    await expenses.saveButton.click();

    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.rows).toHaveCount(FILTER_SEED.length);
    await expect(expenses.rows.first().locator('td').nth(1)).toHaveText('QA-Beta');
  });

  // Regression caught: empty result crashes on sort, or footer keeps stale counts/total.
  test('a search with no match shows the empty state and sorting it stays empty', async () => {
    await expenses.searchInput.fill('zzz-no-such-transaction');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);

    await expenses.sortBy('Amount');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Regression caught: a row dated in another month shows in the current month under a filter.
  test('a row dated in February is not shown in March under an active QA- search', async () => {
    await expenses.addExpense({ description: 'QA-FebOnly', amount: '33.00', category: 'Food', date: '2026-02-10' });

    await expect(expenses.rowByDescription('QA-FebOnly')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(FILTER_SEED.length);
    await expect(expenses.searchInput).toHaveValue('QA-');
  });
});
