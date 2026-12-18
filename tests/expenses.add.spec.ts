import { test, expect } from '@playwright/test';
import { ExpensesPage, CATEGORIES, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Controller view: every posted expense must land in the right period and category,
 * for the right amount, and move the totals by exactly that amount.
 */
test.describe('Expenses — data entry', () => {
  let expenses: ExpensesPage;
  const base = SEED.totalPerMonth; // 1,382.00

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('Add Expense opens a form with date, description, amount, category and Save', async () => {
    await expenses.openForm();
    await expect(expenses.dateInput).toHaveValue('2026-03-15');
    await expect(expenses.descriptionInput).toBeEmpty();
    await expect(expenses.amountInput).toBeEmpty();
    await expect(expenses.formCategorySelect).toHaveValue('Food');
    await expect(expenses.saveButton).toBeVisible();
  });

  test('a saved expense appears in the ledger with its date, category and amount', async () => {
    await expenses.addExpense({ description: 'Client dinner', amount: '100.25', category: 'Entertainment' });

    const row = expenses.rowByDescription('Client dinner');
    await expect(row).toHaveCount(1);
    await expect(row.locator('td').nth(0)).toHaveText('2026-03-15');
    await expect(row.locator('td').nth(2)).toContainText('Entertainment');
    await expect(row.locator('td').nth(3)).toHaveText('-$100.25');
    await expect(expenses.transactionCount).toHaveText('16 transactions');
  });

  test('the footer total moves by exactly the amount posted', async () => {
    await expenses.addExpense({ description: 'Client dinner', amount: '100.25' });
    await expect(expenses.total).toHaveText(`Total: ${usd(base + 100.25)}`);
  });

  test('the form closes and clears itself after a successful save', async () => {
    await expenses.addExpense({ description: 'Parking', amount: '12.50' });
    await expect(expenses.saveButton).toBeHidden();

    await expenses.openForm();
    await expect(expenses.descriptionInput).toBeEmpty();
    await expect(expenses.amountInput).toBeEmpty();
  });

  test('a one-cent expense is booked exactly', async () => {
    await expenses.addExpense({ description: 'Rounding probe', amount: '0.01' });
    await expect(expenses.rowByDescription('Rounding probe').locator('td').nth(3)).toHaveText('-$0.01');
    await expect(expenses.total).toHaveText(`Total: ${usd(base + 0.01)}`);
  });

  test('an expense without a description is not posted', async () => {
    await expenses.openForm();
    await expenses.amountInput.fill('25');
    await expenses.saveButton.click();

    await expect(expenses.descriptionInput).toBeVisible(); // form stays open
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(base)}`);
  });

  test('an expense without an amount is not posted', async () => {
    await expenses.openForm();
    await expenses.descriptionInput.fill('No amount');
    await expenses.saveButton.click();

    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.rowByDescription('No amount')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('an expense can be booked to each of the eight categories', async () => {
    for (const category of CATEGORIES) {
      await expenses.addExpense({ description: `Audit ${category}`, amount: '10', category });
      await expect(expenses.rowByDescription(`Audit ${category}`).locator('td').nth(2)).toContainText(category);
    }
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + CATEGORIES.length);
    await expect(expenses.total).toHaveText(`Total: ${usd(base + 10 * CATEGORIES.length)}`);
  });

  test('an expense dated in February does not inflate March and shows in February', async () => {
    await expenses.addExpense({ description: 'Feb invoice', amount: '50', date: '2026-02-20' });

    // March view is untouched
    await expect(expenses.rowByDescription('Feb invoice')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(base)}`);

    // February view carries it
    await expenses.selectMonth('Feb');
    await expect(expenses.rowByDescription('Feb invoice')).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(base + 50)}`);
  });

  test('Add Expense toggles the form open and closed', async () => {
    await expenses.addExpenseButton.click();
    await expect(expenses.descriptionInput).toBeVisible();
    await expenses.addExpenseButton.click();
    await expect(expenses.descriptionInput).toBeHidden();
  });

  test('two postings add up to their combined amount', async () => {
    await expenses.addExpense({ description: 'Invoice A', amount: '40.50' });
    await expenses.addExpense({ description: 'Invoice B', amount: '59.50' });

    await expect(expenses.transactionCount).toHaveText('17 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(base + 100)}`);
  });

  test('a late-month expense is listed first under the default newest-first order', async () => {
    await expenses.addExpense({ description: 'Month-end accrual', amount: '75', date: '2026-03-28' });
    await expect(expenses.rows.first().locator('td').nth(1)).toHaveText('Month-end accrual');
  });

  test('current behaviour: an expense dated outside Jan–Mar 2026 is accepted but visible in no period', async () => {
    await expenses.addExpense({ description: 'April invoice', amount: '80', date: '2026-04-10' });

    // The form closes (accepted) ...
    await expect(expenses.saveButton).toBeHidden();
    // ... yet the line is not in any of the three selectable periods
    for (const month of ['Mar', 'Feb', 'Jan'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.rowByDescription('April invoice')).toHaveCount(0);
      await expect(expenses.total).toHaveText(`Total: ${usd(base)}`);
    }
  });
});
