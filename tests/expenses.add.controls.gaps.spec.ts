import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Preventive-control gaps found by reading ExpensesTab.handleAdd in src/App.jsx:
 *
 *   if (!fDesc || !fAmt) return;
 *   dispatch({ ..., amount: parseFloat(fAmt), ... })
 *
 * The guard only checks for non-empty strings, so "0", "-50" and "   " all pass.
 * These tests assert the DESIRED control (invalid postings are rejected) and are
 * marked test.fail(): they pass while the gap exists and will start FAILING the day
 * the app enforces the control, at which point remove test.fail().
 *
 * NOTE: "negative/zero amounts are invalid" is an assumed finance policy, not a
 * documented requirement. Confirm it with the product owner.
 */
test.describe('Expenses — preventive controls (known gaps)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a negative amount must not be posted as an expense', async () => {
    test.fail(true, 'Known gap: handleAdd accepts negative amounts (parseFloat("-50")).');
    await expenses.addExpense({ description: 'Negative probe', amount: '-50' });

    await expect(expenses.rowByDescription('Negative probe')).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a zero amount must not be posted as an expense', async () => {
    test.fail(true, 'Known gap: handleAdd accepts "0" because only empty strings are rejected.');
    await expenses.addExpense({ description: 'Zero probe', amount: '0' });

    await expect(expenses.rowByDescription('Zero probe')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a whitespace-only description must not be posted', async () => {
    test.fail(true, 'Known gap: handleAdd does not trim the description.');
    await expenses.addExpense({ description: '   ', amount: '20' });

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
