import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Controller view: sort order is how reviewers find outliers (largest items first,
 * oldest items first). It must be correct and must not change what is listed.
 */
test.describe('Expenses — sorting for review', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('Amount header sorts largest first, with rent at the top', async () => {
    await expenses.sortBy('Amount');
    await expect(expenses.amountCells.first()).toHaveText('-$1,200.00');

    const amounts = await expenses.visibleAmounts();
    expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
  });

  test('a second click on Amount reverses to smallest first', async () => {
    await expenses.sortBy('Amount');
    await expenses.sortBy('Amount');
    await expect(expenses.amountCells.first()).toHaveText('-$5.00'); // seeded Transport line

    const amounts = await expenses.visibleAmounts();
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b));
  });

  test('Category header sorts Z→A first, then A→Z', async () => {
    await expenses.sortBy('Category');
    await expect(expenses.categoryCells.first()).toContainText('Utilities');

    await expenses.sortBy('Category');
    await expect(expenses.categoryCells.first()).toContainText('Entertainment');
  });

  test('Date header toggles between newest-first and oldest-first', async () => {
    await expenses.addExpense({ description: 'Month-end accrual', amount: '75', date: '2026-03-28' });

    // Default order is newest first
    await expect(expenses.dateCells.first()).toHaveText('2026-03-28');

    // Clicking the active column flips it to oldest first (seeded lines are dated the 1st)
    await expenses.sortBy('Date');
    await expect(expenses.dateCells.first()).toHaveText('2026-03-01');
    await expect(expenses.dateCells.last()).toHaveText('2026-03-28');
  });
});
