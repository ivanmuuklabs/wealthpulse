import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  EXTRA_MID_MONTH_PERIOD_CASES,
  EXTRA_DESCRIPTION_SEARCH_CASES,
  MULTI_POSTING_MONTH_CASES,
} from './data/expenses.critical.scenarios.extra';

/**
 * Negative counterparts of the datasets added in expenses.critical.scenarios.extra.ts (PR #133).
 * Same inputs, but never posted (amount missing) or searched in the wrong period,
 * so the seed must stay intact. Mechanism (empty Amount keeps the form open) is the one
 * already used in expenses.negative.critical.spec.ts. Not executed when written.
 */
test.describe('Expenses — negative scenarios for extra critical datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('extra mid-month postings without an amount are rejected and no month changes', async () => {
    await expenses.openForm();
    for (const c of EXTRA_MID_MONTH_PERIOD_CASES) {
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
    for (const c of EXTRA_MID_MONTH_PERIOD_CASES) {
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    }
  });

  test('multi-posting batches submitted without amounts leave the month count and total at the seed', async () => {
    await expenses.openForm();
    for (const c of MULTI_POSTING_MONTH_CASES) {
      for (const p of c.postings) {
        await expenses.dateInput.fill(p.date);
        await expenses.descriptionInput.fill(p.description); // amount left empty
        await expenses.saveButton.click();
        await expect(expenses.descriptionInput).toBeVisible();
      }
      await expenses.selectMonth(c.month);
      // Would be expectedCount / expectedTotal if the postings had been accepted
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.rows).not.toHaveCount(c.expectedCount);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
      for (const p of c.postings) {
        await expect(expenses.rowByDescription(p.description)).toHaveCount(0);
      }
    }
  });

  test('extra search terms for lines that were never posted find nothing', async () => {
    for (const c of EXTRA_DESCRIPTION_SEARCH_CASES) {
      await expenses.searchInput.fill(c.term);
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.transactionCount).toHaveText('0 transactions');
      await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    }
  });

  test('extra search lines rejected for a missing amount are not findable afterwards', async () => {
    await expenses.openForm();
    for (const c of EXTRA_DESCRIPTION_SEARCH_CASES) {
      await expenses.descriptionInput.fill(c.description);
      await expenses.amountInput.fill(''); // missing amount -> rejected
      await expenses.saveButton.click();
      await expect(expenses.descriptionInput).toBeVisible();
    }
    for (const c of EXTRA_DESCRIPTION_SEARCH_CASES) {
      await expenses.searchInput.fill(c.term);
      await expect(expenses.rows).toHaveCount(0);
      await expect(expenses.emptyState).toBeVisible();
    }
  });

  test('a February line is not found by search while viewing January', async () => {
    const c = EXTRA_MID_MONTH_PERIOD_CASES.find((p) => p.visibleIn === 'Feb' && p.verified)!;
    await expenses.addExpense({ description: c.description, amount: c.amount, date: c.date });

    await expenses.selectMonth('Jan');
    await expenses.searchInput.fill(c.description);

    await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });
});
