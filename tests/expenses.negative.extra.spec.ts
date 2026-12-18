import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  EXTRA_PERIOD_CASES,
  EXTRA_SEARCH_CASES,
  REPEATED_POSTING_CASES,
  EXTRA_AMOUNT_CASES,
  EXTRA_REJECTED_CASES,
} from './data/expenses.critical.scenarios.extra';

/**
 * Negative tests for the datasets added in expenses.critical.scenarios.extra.ts (PR #201).
 * Each test submits the dataset inputs in a way that must NOT post anything (or searches
 * for text that was never posted), so the seed must stay intact.
 * Not executed when written: rejection of negative/zero amounts is unconfirmed in the app.
 */
test.describe('Expenses — negative scenarios for extra critical datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('extra mid-month postings without an amount are rejected and no month changes', async () => {
    await expenses.openForm();
    for (const c of EXTRA_PERIOD_CASES) {
      await expenses.dateInput.fill(c.date);
      await expenses.descriptionInput.fill(c.description); // amount left empty
      await expenses.saveButton.click();
      await expect(expenses.descriptionInput).toBeVisible(); // form stays open
    }
    for (const month of ['Jan', 'Feb', 'Mar'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
    for (const c of EXTRA_PERIOD_CASES) {
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    }
  });

  test('extra search terms that were never posted show the empty state', async () => {
    for (const c of EXTRA_SEARCH_CASES) {
      await expenses.searchInput.fill(c.term);
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.transactionCount).toHaveText('0 transactions');
      await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    }
  });

  test('repeated postings submitted without amounts add no rows', async () => {
    await expenses.openForm();
    for (const c of REPEATED_POSTING_CASES) {
      for (let i = 0; i < c.amounts.length; i++) {
        await expenses.descriptionInput.fill(c.description); // amount left empty
        await expenses.saveButton.click();
        await expect(expenses.descriptionInput).toBeVisible();
      }
    }
    for (const c of REPEATED_POSTING_CASES) {
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('extra amount cases submitted without an amount leave the ledger total at the seed', async () => {
    await expenses.openForm();
    for (const c of EXTRA_AMOUNT_CASES) {
      await expenses.descriptionInput.fill(c.description);
      await expenses.amountInput.fill(''); // missing amount -> rejected
      await expenses.saveButton.click();
      await expect(expenses.descriptionInput).toBeVisible();
    }
    for (const c of EXTRA_AMOUNT_CASES) {
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('negative, zero and non-numeric amounts are rejected and nothing is posted', async () => {
    await expenses.openForm();
    for (const c of EXTRA_REJECTED_CASES) {
      await expenses.descriptionInput.fill(c.description);
      await expenses.amountInput.fill('');
      // The field is type="number": letters are filtered by the browser, so type instead of fill
      await expenses.amountInput.pressSequentially(c.amount);
      await expenses.saveButton.click();
      await expect(expenses.descriptionInput).toBeVisible(); // form stays open
    }
    for (const c of EXTRA_REJECTED_CASES) {
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
