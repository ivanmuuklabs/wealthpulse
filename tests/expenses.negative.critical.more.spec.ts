import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  MORE_MID_MONTH_PERIOD_CASES,
  MORE_DESCRIPTION_SEARCH_CASES,
  CATEGORY_MULTI_POSTING_CASES,
} from './data/expenses.critical.scenarios.more';

/**
 * Negative counterparts of the datasets in expenses.critical.scenarios.more.ts.
 * Same inputs, but never posted (amount missing) or searched with text that was
 * never posted, so the seed must stay intact.
 * Not executed yet: expectations derive from SEED and from the behaviour already
 * used in expenses.negative.critical.spec.ts (empty Amount keeps the form open).
 */
test.describe('Expenses — negative scenarios for more critical datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('mid-month postings without an amount are rejected and no month changes', async () => {
    await expenses.openForm();
    for (const c of MORE_MID_MONTH_PERIOD_CASES) {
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
    for (const c of MORE_MID_MONTH_PERIOD_CASES) {
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    }
  });

  test('searching the full descriptions of never-posted lines finds nothing', async () => {
    for (const c of MORE_DESCRIPTION_SEARCH_CASES) {
      await expenses.searchInput.fill(c.description);
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.transactionCount).toHaveText('0 transactions');
      await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    }
  });

  test('rejected multi-postings keep each category subtotal at the seed', async () => {
    await expenses.openForm();
    for (const c of CATEGORY_MULTI_POSTING_CASES) {
      for (const p of c.postings) {
        await expenses.descriptionInput.fill(p.description);
        await expenses.formCategorySelect.selectOption(c.category);
        await expenses.amountInput.fill(''); // missing amount -> rejected
        await expenses.saveButton.click();
        await expect(expenses.descriptionInput).toBeVisible();
      }
    }
    for (const c of CATEGORY_MULTI_POSTING_CASES) {
      await expenses.categoryFilter.selectOption(c.category);
      await expect(expenses.rows).toHaveCount(c.expectedCategoryCount - c.postings.length);
      await expect(expenses.total).toHaveText(
        `Total: ${usd(SEED.byCategory[c.category].total)}`,
      );
      for (const p of c.postings) {
        await expect(expenses.rowByDescription(p.description)).toHaveCount(0);
      }
    }
  });

  test('rejected multi-postings leave the March ledger total at the seed', async () => {
    await expenses.openForm();
    for (const c of CATEGORY_MULTI_POSTING_CASES) {
      for (const p of c.postings) {
        await expenses.descriptionInput.fill(p.description); // amount left empty
        await expenses.saveButton.click();
        await expect(expenses.descriptionInput).toBeVisible();
      }
    }
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    await expect(expenses.transactionCount).toHaveText(`${SEED.transactionsPerMonth} transactions`);
  });

  test('a rejected posting is not findable through search afterwards', async () => {
    await expenses.openForm();
    for (const c of MORE_MID_MONTH_PERIOD_CASES) {
      await expenses.dateInput.fill(c.date);
      await expenses.descriptionInput.fill(c.description); // amount left empty
      await expenses.saveButton.click();
      await expect(expenses.descriptionInput).toBeVisible();
    }
    for (const c of MORE_MID_MONTH_PERIOD_CASES) {
      await expenses.searchInput.fill(c.description);
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.transactionCount).toHaveText('0 transactions');
    }
  });
});
