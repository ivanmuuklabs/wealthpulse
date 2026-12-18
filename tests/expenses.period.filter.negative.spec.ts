import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative tests complementing tests/expenses.period.filter.spec.ts (PR #137).
 * They check what must NOT show up when slicing the ledger by period, category
 * and search after a line is added (or rejected).
 *
 * Not executed or type-checked. Expectations rely on the seed documented in
 * tests/helpers/expensesSetup.ts and on the period filter matching the date's
 * year-month (as asserted by dateCells in the happy-path spec).
 */
test.describe('Expenses — period/filter negative scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a Mar line added under the Food filter does not leak into the Feb Food slice', async () => {
    // Regression caught: new line appears in a period other than its own date
    await expenses.addExpense({
      description: 'Late invoice', amount: '5', category: 'Food', date: '2026-03-28',
    });
    await expect(expenses.rowByDescription('Late invoice')).toHaveCount(1);

    await expenses.selectMonth('Feb');
    await expenses.categoryFilter.selectOption('Food');

    await expect(expenses.rowByDescription('Late invoice')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
  });

  test('a line dated in Jan added while Mar is selected is not shown in Mar', async () => {
    // Regression caught: period filter ignoring the entered date
    await expenses.addExpense({
      description: 'Backdated invoice', amount: '7', category: 'Food', date: '2026-01-10',
    });

    await expect(expenses.rowByDescription('Backdated invoice')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a rejected add (empty description) does not appear in the Food category slice', async () => {
    // Regression caught: an invalid save still reaching the filtered totals
    await expenses.addExpense({ description: '', amount: '9', category: 'Food', date: '2026-03-28' });

    await expenses.categoryFilter.selectOption('Food');

    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
  });

  test('searching the new line description under the Housing filter shows the empty state', async () => {
    // Regression caught: category filter not excluding a newly added line of another category
    await expenses.addExpense({
      description: 'Late invoice', amount: '5', category: 'Food', date: '2026-03-28',
    });
    await expect(expenses.rowByDescription('Late invoice')).toHaveCount(1);

    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill('late invoice');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a seeded Food description searched under the Health filter in Jan returns nothing', async () => {
    // Regression caught: month x category x search combination leaking rows from another category
    await expenses.selectMonth('Jan');
    await expenses.categoryFilter.selectOption('Health');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Health.count);

    await expenses.searchInput.fill('whole');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });
});
