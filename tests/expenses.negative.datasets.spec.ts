import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { DESCRIPTION_CASES, SEARCH_CASES } from './data/expenses.scenarios';

// Only entries flagged verified: true are consumed here (app behaviour already observed).
const byTitle = <T extends { title: string; verified: boolean }>(list: T[], title: string): T => {
  const item = list.find((c) => c.title === title);
  if (!item || !item.verified) throw new Error(`Verified dataset entry not found: ${title}`);
  return item;
};

/**
 * Negative tests for the Expenses section, driven by tests/data/expenses.scenarios.ts.
 * Complements expenses.negative.spec.ts and expenses.add.controls.gaps.spec.ts
 * (does not repeat: 'abc' amount, <b> markup, cleared date, '.*' search, empty amount, -50/0/'   ').
 */
test.describe('Expenses — negative scenarios (datasets)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('an empty description with a valid amount is rejected and nothing is posted', async () => {
    // Fails if handleAdd stops guarding against an empty description.
    await expenses.openForm();
    await expenses.amountInput.fill('55');
    await expenses.saveButton.click();

    await expect(expenses.descriptionInput).toBeVisible(); // form stays open
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('submitting the form with both fields empty posts nothing in any period', async () => {
    await expenses.openForm();
    await expenses.saveButton.click();

    await expect(expenses.descriptionInput).toBeVisible();
    for (const month of ['Mar', 'Feb', 'Jan'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  });

  test('a script tag in the description is displayed as text and does not execute', async ({ page }) => {
    const { description } = byTitle(DESCRIPTION_CASES, 'script tag text');
    let dialogOpened = false;
    page.on('dialog', async (dialog) => {
      dialogOpened = true;
      await dialog.dismiss();
    });

    await expenses.addExpense({ description, amount: '10' });

    const row = expenses.rowByDescription(description);
    await expect(row).toHaveCount(1);
    await expect(row.locator('script')).toHaveCount(0);
    expect(dialogOpened).toBe(false);
  });

  test('SQL-like text in the description is stored verbatim and leaves existing rows intact', async () => {
    const { description } = byTitle(DESCRIPTION_CASES, 'SQL-like text');

    await expenses.addExpense({ description, amount: '10' });

    await expect(expenses.rowByDescription(description)).toHaveCount(1);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth + 10)}`);
  });

  test('a search that matches nothing shows the empty state and clearing it restores the ledger', async () => {
    const { term } = byTitle(SEARCH_CASES, 'query matching nothing');

    await expenses.searchInput.fill(term);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);

    await expenses.searchInput.fill('');
    await expect(expenses.emptyState).toBeHidden();
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
