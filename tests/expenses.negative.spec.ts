import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, kpiValue, SEED } from './helpers/expensesSetup';

/**
 * Negative tests complementing PR #76. They cover inputs and flows the existing
 * specs do not: non-numeric typing, markup in descriptions, a cleared date,
 * regex-like search text, and rejected submissions leaking into other tabs.
 */
test.describe('Expenses — negative scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('non-numeric text typed into Amount is rejected and nothing is posted', async () => {
    await expenses.openForm();
    await expenses.descriptionInput.fill('Letters probe');
    // The field is type="number": letters are not accepted by the browser
    await expenses.amountInput.pressSequentially('abc');
    await expect(expenses.amountInput).toHaveValue('');

    await expenses.saveButton.click();
    await expect(expenses.descriptionInput).toBeVisible(); // form stays open
    await expect(expenses.rowByDescription('Letters probe')).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('markup in a description is shown as plain text, not rendered as HTML', async () => {
    await expenses.addExpense({ description: '<b>bold</b>', amount: '10' });

    const row = expenses.rowByDescription('<b>bold</b>');
    await expect(row).toHaveCount(1);
    await expect(row.locator('b')).toHaveCount(0);
  });

  test('an expense saved with the date cleared is accepted but appears in no period', async () => {
    await expenses.openForm();
    await expenses.dateInput.fill('');
    await expenses.descriptionInput.fill('Undated invoice');
    await expenses.amountInput.fill('45');
    await expenses.saveButton.click();

    await expect(expenses.saveButton).toBeHidden(); // accepted
    for (const month of ['Mar', 'Feb', 'Jan'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rowByDescription('Undated invoice')).toHaveCount(0);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  });

  test('search text with regex wildcards is matched literally and finds nothing', async () => {
    await expenses.searchInput.fill('.*');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a rejected submission leaves the Charts KPIs unchanged', async ({ page }) => {
    await expenses.openForm();
    await expenses.descriptionInput.fill('No amount given'); // amount left empty
    await expenses.saveButton.click();
    await expect(expenses.descriptionInput).toBeVisible();

    await goToTab(page, 'Charts');
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
    await expect(kpiValue(page, 'Total Spent')).toHaveText(usd(SEED.totalPerMonth));
    await expect(kpiValue(page, 'Transactions')).toHaveText(String(SEED.transactionsPerMonth));
  });
});
