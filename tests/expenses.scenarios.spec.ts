import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  AMOUNT_CASES,
  PERIOD_CASES,
  DESCRIPTION_CASES,
  SEARCH_CASES,
  POSTING_BATCHES,
} from './data/expenses.scenarios';

/**
 * Data-driven happy paths over tests/data/expenses.scenarios.ts.
 * Only entries flagged `verified: true` are consumed; unverified ones need a first
 * observation of the app before being asserted.
 */
test.describe('Expenses — scenario datasets (happy paths)', () => {
  let expenses: ExpensesPage;
  const base = SEED.totalPerMonth;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const c of AMOUNT_CASES.filter((a) => a.verified)) {
    test(`amount: ${c.title} moves the March total by exactly its value`, async () => {
      await expenses.addExpense({ description: c.description, amount: c.amount, category: c.category });

      await expect(expenses.rowByDescription(c.description)).toHaveCount(1);
      await expect(expenses.rowByDescription(c.description).locator('td').nth(2)).toContainText(c.category);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
      await expect(expenses.total).toHaveText(`Total: ${usd(base + c.expectedTotalDelta)}`);
    });
  }

  for (const c of PERIOD_CASES.filter((p) => p.verified && p.visibleIn)) {
    test(`period: ${c.title} is listed in ${c.visibleIn}`, async () => {
      await expenses.addExpense({ description: c.description, amount: c.amount, date: c.date });

      await expenses.selectMonth(c.visibleIn!);
      const row = expenses.rowByDescription(c.description);
      await expect(row).toHaveCount(1);
      await expect(row.locator('td').nth(0)).toHaveText(c.date);
      await expect(expenses.total).toHaveText(`Total: ${usd(base + Number(c.amount))}`);
    });
  }

  for (const c of DESCRIPTION_CASES.filter((d) => d.verified)) {
    test(`description: ${c.title} is displayed verbatim`, async () => {
      await expenses.addExpense({ description: c.description, amount: '10' });

      await expect(expenses.rowByDescription(c.description)).toHaveCount(1);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
    });
  }

  for (const c of SEARCH_CASES.filter((s) => s.verified && s.expectedRows === 0)) {
    test(`search: ${c.title} shows the empty state`, async () => {
      await expenses.searchInput.fill(c.term);

      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.rows).toHaveCount(0);
    });
  }

  for (const batch of POSTING_BATCHES) {
    test(`batch: ${batch.title} updates count and total`, async () => {
      for (const p of batch.postings) {
        await expenses.addExpense(p);
      }

      await expect(expenses.rows).toHaveCount(batch.expectedCount);
      await expect(expenses.transactionCount).toHaveText(`${batch.expectedCount} transactions`);
      await expect(expenses.total).toHaveText(`Total: ${usd(batch.expectedTotal)}`);
    });
  }
});
