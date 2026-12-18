import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative paths complementary to expenses.filter.search.negative.spec.ts:
 *  - search is a plain substring match (no regex / wildcard semantics)
 *  - search on a date fragment that exists in no period
 *  - saving an incomplete "New Expense" form must not create a transaction
 *    (the app ignores Save when description or amount is empty)
 *  - an empty search result survives a period change
 */
test.describe('Expenses — negative input cases (seeded ledger)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a regex wildcard in the search is treated as literal text and matches nothing', async () => {
    await expenses.searchInput.fill('.*');

    // Would fail if search were changed to regex matching (every row would stay visible)
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('searching a date fragment that exists in no period shows the empty state', async () => {
    await expenses.searchInput.fill('2026-12');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('saving without a description does not add a transaction', async () => {
    await expenses.addExpense({ description: '', amount: '25' });

    // Form stays open and the ledger is unchanged
    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('saving without an amount does not add a transaction', async () => {
    await expenses.addExpense({ description: 'Orphan expense', amount: '' });

    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.rowByDescription('Orphan expense')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a no-hit search stays empty with a zero total after switching period', async () => {
    await expenses.searchInput.fill('zzz-no-such-vendor');
    await expect(expenses.emptyState).toBeVisible();

    await expenses.selectMonth('Feb');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });
});
