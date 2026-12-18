import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  CATEGORY_POSTING_CASES,
  MID_MONTH_PERIOD_CASES,
  CROSS_PERIOD_BATCHES,
  DESCRIPTION_SEARCH_CASES,
  SEED_SEARCH_CASES,
} from './data/expenses.critical.scenarios';

/**
 * Negative counterparts of the datasets in expenses.critical.scenarios.ts:
 * the same inputs, but never posted (or rejected), so the seed must stay intact.
 * Not executed yet: expectations are derived from SEED and from the behaviour
 * already observed in expenses.negative.spec.ts (empty Amount keeps the form open).
 */
test.describe('Expenses — negative scenarios for critical datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('searching for descriptions that were never posted finds nothing', async () => {
    for (const c of DESCRIPTION_SEARCH_CASES) {
      await expenses.searchInput.fill(c.term);
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.transactionCount).toHaveText('0 transactions');
      await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    }
  });

  test('a mid-month posting without an amount is rejected and no month changes', async () => {
    await expenses.openForm();
    for (const c of MID_MONTH_PERIOD_CASES) {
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
    for (const c of MID_MONTH_PERIOD_CASES) {
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    }
  });

  test('a rejected posting in any category leaves that category subtotal at the seed', async () => {
    await expenses.openForm();
    for (const c of CATEGORY_POSTING_CASES) {
      await expenses.descriptionInput.fill(c.description);
      await expenses.formCategorySelect.selectOption(c.category);
      await expenses.amountInput.fill(''); // missing amount -> rejected
      await expenses.saveButton.click();
      await expect(expenses.descriptionInput).toBeVisible();
    }
    for (const c of CATEGORY_POSTING_CASES) {
      await expenses.categoryFilter.selectOption(c.category);
      await expect(expenses.rows).toHaveCount(c.expectedCategoryCount - 1);
      await expect(expenses.total).toHaveText(`Total: ${usd(c.expectedCategoryTotal - Number(c.amount))}`);
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    }
  });

  test('a cross-period batch submitted without amounts leaves Jan, Feb and Mar untouched', async () => {
    await expenses.openForm();
    for (const batch of CROSS_PERIOD_BATCHES) {
      for (const p of batch.postings) {
        await expenses.dateInput.fill(p.date);
        await expenses.descriptionInput.fill(p.description); // amount left empty
        await expenses.saveButton.click();
        await expect(expenses.descriptionInput).toBeVisible();
      }
      for (const p of batch.postings) {
        await expenses.selectMonth(p.month);
        await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
        await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
        await expect(expenses.rowByDescription(p.description)).toHaveCount(0);
      }
    }
  });

  test('seed searches that match nothing show the empty state', async () => {
    const noMatch = SEED_SEARCH_CASES.filter((c) => c.expectedRows === 0);
    expect(noMatch.length).toBeGreaterThan(0);
    for (const c of noMatch) {
      await expenses.searchInput.fill(c.term);
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.transactionCount).toHaveText('0 transactions');
      await expect(expenses.total).toHaveText(`Total: ${usd(c.expectedTotal)}`);
    }
  });
});
