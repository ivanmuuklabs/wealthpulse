import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { DESCRIPTION_CASES, PERIOD_CASES, SEARCH_CASES } from './data/expenses.scenarios';

/**
 * Negative tests complementing tests/expenses.scenarios.spec.ts (PR #82).
 * They reuse the scenario datasets for hostile / out-of-range inputs and assert that
 * nothing unexpected happens (no script execution, no data loss, no phantom rows).
 */
test.describe('Expenses — scenario datasets (negative)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a script-tag description is stored as text and never executed', async ({ page }) => {
    const c = DESCRIPTION_CASES.find((d) => d.title === 'script tag text')!;
    let dialogShown = false;
    page.on('dialog', async (d) => {
      dialogShown = true;
      await d.dismiss();
    });

    await expenses.addExpense({ description: c.description, amount: '10' });

    const row = expenses.rowByDescription(c.description);
    await expect(row).toHaveCount(1);
    await expect(row.locator('script')).toHaveCount(0);
    expect(dialogShown).toBe(false); // regression: description rendered as HTML -> alert fires
  });

  test('a SQL-like description is treated as plain text and does not alter the ledger', async () => {
    const c = DESCRIPTION_CASES.find((d) => d.title === 'SQL-like text')!;

    await expenses.addExpense({ description: c.description, amount: '10' });

    // Exactly one new row; every seeded row is still there
    await expect(expenses.rowByDescription(c.description)).toHaveCount(1);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth + 10)}`);
  });

  test('submitting an amount without a description is rejected and posts nothing', async () => {
    await expenses.openForm();
    await expenses.amountInput.fill('77'); // description left empty
    await expenses.saveButton.click();

    await expect(expenses.descriptionInput).toBeVisible(); // form stays open
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('an unmatched parenthesis in search finds nothing and the ledger recovers when cleared', async () => {
    const c = SEARCH_CASES.find((s) => s.title === 'unmatched parenthesis does not break search')!;

    await expenses.searchInput.fill(c.term);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);

    await expenses.searchInput.fill('');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('an expense dated before the selectable window (Dec 2025) appears in no month', async () => {
    const c = PERIOD_CASES.find((p) => p.title === 'last day before the window (Dec 2025)')!;

    await expenses.addExpense({ description: c.description, amount: c.amount, date: c.date });

    for (const month of ['Mar', 'Feb', 'Jan'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  });
});
