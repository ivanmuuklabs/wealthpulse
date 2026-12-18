import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative counterparts to tests/expenses.critical.scenarios.spec.ts (PR #99).
 * They reuse the same posting/period/search mechanics, but assert what must NOT
 * happen: lines leaking into other periods, non-matching searches, and
 * rejected submissions altering any period.
 */
test.describe('Expenses — critical scenarios (negative)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a January posting is not listed in the March view', async () => {
    await expenses.addExpense({ description: 'Jan only booking', amount: '115', date: '2026-01-15' });

    // Fails if the ledger ignores the selected period
    await expenses.selectMonth('Mar');
    await expect(expenses.rowByDescription('Jan only booking')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('searching for a line posted in another month finds nothing in the current month', async () => {
    await expenses.addExpense({ description: 'Feb search probe', amount: '21', date: '2026-02-01' });

    await expenses.selectMonth('Mar');
    await expenses.searchInput.fill('Feb search probe');
    // Fails if search runs over all periods instead of the selected one
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a search term with extra trailing characters does not match a posted line', async () => {
    await expenses.addExpense({ description: 'Consulting retainer Q4', amount: '480' });

    await expenses.searchInput.fill('retainer Q4 extra');
    // Fails if search matches loosely (e.g. per-word) instead of by substring
    await expect(expenses.rowByDescription('Consulting retainer Q4')).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('saving with an empty description is rejected and posts nothing', async () => {
    await expenses.openForm();
    await expenses.amountInput.fill('77');
    await expenses.saveButton.click();

    // handleAdd guard (!fDesc): form stays open, ledger unchanged
    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a rejected submission leaves every month at the seed baseline', async () => {
    await expenses.openForm();
    await expenses.dateInput.fill('2026-01-15');
    await expenses.descriptionInput.fill('No amount, January');
    await expenses.saveButton.click(); // amount empty -> rejected
    await expect(expenses.descriptionInput).toBeVisible();

    for (const month of ['Jan', 'Feb', 'Mar'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rowByDescription('No amount, January')).toHaveCount(0);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  });
});
