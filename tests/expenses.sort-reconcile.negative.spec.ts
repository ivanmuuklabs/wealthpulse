import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, kpiValue, budgetCard, SEED } from './helpers/expensesSetup';

/**
 * Negative counterparts to tests/expenses.sort-reconcile.scenarios.spec.ts.
 * They use the one rejection control documented in expenses.negative.spec.ts
 * (handleAdd: `if (!fDesc || !fAmt) return;`) and assert that a REJECTED posting
 * leaves sort order, per-month figures and Charts/Budgets figures untouched.
 * Not executed or type-checked when authored.
 */
test.describe('Expenses — rejected postings do not disturb sort, months or reconciliation', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a rejected empty-description posting does not change the Amount sort order', async () => {
    await expenses.sortBy('Amount');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    const before = await expenses.visibleAmounts();

    await expenses.addExpense({ description: '', amount: '999999.99' });

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    expect(await expenses.visibleAmounts()).toEqual(before);
  });

  test('a rejected empty-amount posting does not change the Date sort order', async () => {
    await expenses.sortBy('Date');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    const before = await expenses.dateCells.allTextContents();

    await expenses.addExpense({ description: 'Rejected no amount', amount: '', date: '2000-01-01' });

    await expect(expenses.rowByDescription('Rejected no amount')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    expect(await expenses.dateCells.allTextContents()).toEqual(before);
  });

  test('a rejected posting leaves Jan, Feb and Mar row counts and totals unchanged', async () => {
    await expenses.addExpense({ description: '', amount: '', date: '2000-02-10' });

    for (const month of ['Jan', 'Feb', 'Mar'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  });

  test('a rejected posting does not change Charts Total Spent, Transactions or Net Savings', async ({ page }) => {
    await goToTab(page, 'Charts');
    const before = {
      spent: await kpiValue(page, 'Total Spent').textContent(),
      txns: await kpiValue(page, 'Transactions').textContent(),
      net: await kpiValue(page, 'Net Savings').textContent(),
    };

    await goToTab(page, 'Expenses');
    await expenses.addExpense({ description: '', amount: '0.01' });
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);

    await goToTab(page, 'Charts');
    await expect(kpiValue(page, 'Total Spent')).toHaveText(before.spent ?? '');
    await expect(kpiValue(page, 'Transactions')).toHaveText(before.txns ?? '');
    await expect(kpiValue(page, 'Net Savings')).toHaveText(before.net ?? '');
  });

  test('a rejected Housing posting does not change the Budgets Housing card', async ({ page }) => {
    await goToTab(page, 'Budgets');
    const before = await budgetCard(page, 'Housing').textContent();

    await goToTab(page, 'Expenses');
    await expenses.addExpense({ description: '', amount: '1200.01', category: 'Housing' });
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);

    await goToTab(page, 'Budgets');
    await expect(budgetCard(page, 'Housing')).toHaveText(before ?? '');
  });
});
