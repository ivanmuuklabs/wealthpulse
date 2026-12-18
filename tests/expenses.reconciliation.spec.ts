import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, kpiValue, budgetCard, SEED } from './helpers/expensesSetup';

/**
 * Controller view: the ledger is the single source of truth. What is posted on
 * Expenses must flow, to the cent, into the Charts KPIs and the Budgets tab.
 */
test.describe('Expenses — reconciliation with Charts and Budgets', () => {
  let expenses: ExpensesPage;
  const base = SEED.totalPerMonth; // 1,382.00

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a posted expense is reflected in the Charts Total Spent and Transactions KPIs', async ({ page }) => {
    await expenses.addExpense({ description: 'Team offsite', amount: '100', category: 'Entertainment' });
    await goToTab(page, 'Charts');

    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
    await expect(kpiValue(page, 'Total Spent')).toHaveText(usd(base + 100));
    await expect(kpiValue(page, 'Transactions')).toHaveText('16');
  });

  test('a posted expense raises the category spend and percentage on Budgets', async ({ page }) => {
    // Entertainment: seeded $20.00 of a $200.00 budget
    await expenses.addExpense({ description: 'Team offsite', amount: '100', category: 'Entertainment' });
    await goToTab(page, 'Budgets');

    const card = budgetCard(page, 'Entertainment');
    await expect(card).toContainText('$120.00 of $200.00');
    await expect(card).toContainText('60%');
    await expect(card).toContainText('$80.00 left');
  });

  test('an expense that exceeds the category budget is flagged as over budget', async ({ page }) => {
    await expenses.addExpense({ description: 'Conference tickets', amount: '200', category: 'Entertainment' });
    await goToTab(page, 'Budgets');

    const card = budgetCard(page, 'Entertainment');
    await expect(card).toContainText('$220.00 of $200.00');
    await expect(card).toContainText('$20.00 over');
    await expect(card).toContainText('110%');
  });

  test('the Charts Total Spent equals the Expenses footer total in every period', async ({ page }) => {
    for (const month of ['Jan', 'Feb', 'Mar'] as const) {
      await goToTab(page, 'Expenses');
      await expenses.selectMonth(month);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      const footer = ((await expenses.total.textContent()) ?? '').replace('Total:', '').trim();

      await goToTab(page, 'Charts');
      await expect(kpiValue(page, 'Total Spent')).toHaveText(footer);
    }
  });

  test('the Budgets Total Spent equals the Expenses footer total after a posting', async ({ page }) => {
    await expenses.addExpense({ description: 'Odd amount', amount: '33.33' });
    await expect(expenses.total).toHaveText(`Total: ${usd(base + 33.33)}`);

    await goToTab(page, 'Budgets');
    await expect(kpiValue(page, 'Total Spent')).toHaveText(usd(base + 33.33));
  });

  test('Net Savings on Charts equals monthly income minus the ledger total', async ({ page }) => {
    await expenses.addExpense({ description: 'Equipment', amount: '250', category: 'Shopping' });
    await goToTab(page, 'Charts');

    await expect(kpiValue(page, 'Net Savings')).toHaveText(usd(SEED.monthlyIncome - (base + 250)));
  });

  test('signing out discards session postings and the next login starts from the seeded ledger', async ({ page, }) => {
    await expenses.addExpense({ description: 'Session-only expense', amount: '60' });
    await expect(expenses.rowByDescription('Session-only expense')).toHaveCount(1);

    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();

    // Log back in through the same page object flow used everywhere else
    await page.getByPlaceholder('demo', { exact: true }).fill('demo');
    await page.getByPlaceholder('demo123', { exact: true }).fill('demo123');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expenses.navigate();

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.rowByDescription('Session-only expense')).toHaveCount(0);
  });
});
