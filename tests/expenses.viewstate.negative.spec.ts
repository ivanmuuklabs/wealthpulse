import { test, expect } from '@playwright/test';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { ExpensesPage, usd } from './pages/ExpensesPage';

/**
 * Negative tests derived from the scenarios in tests/data/expensesFormAndViewStateScenarios.ts (PR #127).
 * Expectations come from reading the scenario data/notes; not executed when written.
 * Added rows use the "QA-" prefix, which never occurs in seeded descriptions.
 */
test.describe('Expenses — negative view-state and input edge cases', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expenses.selectMonth('Mar');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a whitespace-only search hides rows that contain no space', async () => {
    await expenses.addExpense({ description: 'QA-NoSpace', amount: '1.00', category: 'Food', date: '2026-03-02' });
    await expenses.addExpense({ description: 'QA-With Space', amount: '2.00', category: 'Food', date: '2026-03-03' });

    await expenses.searchInput.fill(' ');

    await expect(expenses.rowByDescription('QA-With Space')).toHaveCount(1);
    await expect(expenses.rowByDescription('QA-NoSpace')).toHaveCount(0);
  });

  test('searching a March date while viewing February finds nothing', async () => {
    await expenses.addExpense({ description: 'QA-MarRow', amount: '6.00', category: 'Food', date: '2026-03-08' });

    await expenses.selectMonth('Feb');
    await expenses.searchInput.fill('2026-03');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  test('a row that does not match the active category filter is not listed and leaves the total unchanged', async () => {
    await expenses.categoryFilter.selectOption('Food');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);

    await expenses.addExpense({ description: 'QA-HousingHidden', amount: '40.00', category: 'Housing', date: '2026-03-10' });

    await expect(expenses.rowByDescription('QA-HousingHidden')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
  });

  test('a search with no match shows "0 transactions" and a zero total', async () => {
    await expenses.searchInput.fill('QA-no-such-description');

    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a row posted with an empty date is visible in no month', async () => {
    // Characterization: handleAdd only checks description and amount, so the empty date is accepted.
    await expenses.openForm();
    await expenses.dateInput.fill('');
    await expenses.descriptionInput.fill('QA-NoDate');
    await expenses.amountInput.fill('13.00');
    await expenses.saveButton.click();

    for (const month of ['Jan', 'Feb', 'Mar'] as const) {
      await expenses.selectMonth(month);
      await expenses.searchInput.fill('QA-NoDate');
      await expect(expenses.rowByDescription('QA-NoDate')).toHaveCount(0);
    }
  });
});
