import { test, expect } from '@playwright/test';
import { ExpensesPage, Month } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative tests derived from the scenarios in tests/data/expensesTabLifecycleScenarios.ts (PR #156):
 * inputs that must NOT match / must NOT appear in the current view.
 * Not executed when written; expectations come from the dataset's reading of src/App.jsx.
 */
test.describe('Expenses — negative lifecycle and search scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('search treats "." as a literal character, so "QA-." matches nothing', async () => {
    await expenses.addExpense({ description: 'QA-Alpha', amount: '10.00', category: 'Food', date: '2026-03-05' });
    await expenses.searchInput.fill('QA-');
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(1);

    // A regex "QA-." would match QA-Alpha; a literal search must not
    await expenses.searchInput.fill('QA-.');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  test('search treats ".*" as literal text and returns the empty state', async () => {
    await expenses.searchInput.fill('.*');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  test('an unbalanced "(" in search does not break the ledger and matches nothing', async ({ page }) => {
    await expenses.searchInput.fill('(');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.heading).toBeVisible();

    // The view recovers once the query is cleared
    await expenses.searchInput.fill('');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(page.getByText('March 2026')).toBeVisible();
  });

  test('a February-dated row added from the March view is not shown in March', async () => {
    await expenses.addExpense({ description: 'QA-OtherMonth', amount: '70.00', category: 'Health', date: '2026-02-10' });

    // March must be untouched
    await expect(expenses.rowByDescription('QA-OtherMonth')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);

    // It only appears in February
    await expenses.selectMonth('Feb');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
    await expect(expenses.rowByDescription('QA-OtherMonth')).toHaveCount(1);
  });

  test('rows dated outside Jan–Mar 2026 are not shown in any month', async () => {
    await expenses.addExpense({ description: 'QA-Dec2025', amount: '500.00', category: 'Shopping', date: '2025-12-31' });
    await expenses.addExpense({ description: 'QA-Apr2026', amount: '500.00', category: 'Shopping', date: '2026-04-01' });

    for (const month of ['Jan', 'Feb', 'Mar'] as Month[]) {
      await expenses.selectMonth(month);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.rowByDescription('QA-Dec2025')).toHaveCount(0);
      await expect(expenses.rowByDescription('QA-Apr2026')).toHaveCount(0);
    }
  });
});
