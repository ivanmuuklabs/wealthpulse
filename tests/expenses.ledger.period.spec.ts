import { test, expect } from '@playwright/test';
import { ExpensesPage, CATEGORIES, parseMoney, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, SEED } from './helpers/expensesSetup';

/**
 * Controller view: is the ledger complete, correctly signed, correctly classified
 * and correctly scoped to the reporting period?
 */
test.describe('Expenses — ledger integrity and period control', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
  });

  test('ledger opens on March 2026 with the 15 seeded transactions', async ({ page }) => {
    await expect(expenses.heading).toBeVisible();
    await expect(page.getByText('March 2026')).toBeVisible();
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.transactionCount).toHaveText('15 transactions');
  });

  test('footer total reconciles to the sum of the listed lines', async () => {
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    const lines = await expenses.visibleAmounts();
    const sum = Math.round(lines.reduce((a, b) => a + b, 0) * 100) / 100;
    expect(await expenses.totalValue()).toBe(sum);
  });

  test('seeded March spend is $1,382.00', async () => {
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('every ledger line is presented as an outflow with two decimals', async () => {
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.amountCells).toHaveText(
      Array(SEED.transactionsPerMonth).fill(/^-\$[\d,]+\.\d{2}$/),
    );
  });

  test('every ledger line is booked to a valid category', async () => {
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    const valid = new RegExp(`(${CATEGORIES.join('|')})$`);
    await expect(expenses.categoryCells).toHaveText(Array(SEED.transactionsPerMonth).fill(valid));
  });

  test('category filter offers All plus exactly the eight categories', async () => {
    await expect(expenses.categoryFilter.locator('option')).toHaveText([
      'All Categories',
      ...CATEGORIES,
    ]);
  });

  test('switching to February updates the period label', async ({ page }) => {
    await expenses.selectMonth('Feb');
    await expect(page.getByText('February 2026')).toBeVisible();
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('January view only contains lines dated in January 2026', async () => {
    await expenses.selectMonth('Jan');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.dateCells).toHaveText(
      Array(SEED.transactionsPerMonth).fill(/^2026-01-\d{2}$/),
    );
  });

  test('selected period is kept when leaving Expenses and coming back', async ({ page }) => {
    await expenses.selectMonth('Jan');
    await goToTab(page, 'Charts');
    await goToTab(page, 'Expenses');
    await expect(page.getByText('January 2026')).toBeVisible();
    await expect(expenses.dateCells.first()).toHaveText(/^2026-01-/);
  });

  test('new-expense form defaults its date to the 15th of the period the tab opens in', async ({ page }) => {
    // The form date is initialised when the tab mounts, so change the period elsewhere first
    await goToTab(page, 'Budgets');
    await page.getByRole('button', { name: 'Feb', exact: true }).click();
    await goToTab(page, 'Expenses');
    await expenses.openForm();
    await expect(expenses.dateInput).toHaveValue('2026-02-15');
    // sanity: parseMoney is exercised elsewhere; keep import used for type-safety of helpers
    expect(parseMoney('$1.00')).toBe(1);
  });
});
