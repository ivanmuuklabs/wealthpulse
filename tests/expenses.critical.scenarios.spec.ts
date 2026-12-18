import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  MID_MONTH_PERIOD_CASES,
  CROSS_PERIOD_BATCHES,
  DESCRIPTION_SEARCH_CASES,
} from './data/expenses.critical.scenarios';

/**
 * Data-driven happy paths over tests/data/expenses.critical.scenarios.ts.
 * Only `verified: true` entries are consumed. CATEGORY_POSTING_CASES and
 * SEED_SEARCH_CASES are all `verified: false` and are intentionally not asserted
 * until observed on a first run.
 */
test.describe('Expenses — critical scenario datasets (happy paths)', () => {
  let expenses: ExpensesPage;
  const base = SEED.totalPerMonth;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const c of MID_MONTH_PERIOD_CASES.filter((p) => p.verified)) {
    test(`period: ${c.title} is listed in ${c.visibleIn} and leaves other months untouched`, async () => {
      await expenses.addExpense({ description: c.description, amount: c.amount, date: c.date });

      // Posted month shows the new line and moves by exactly the amount
      await expenses.selectMonth(c.visibleIn);
      const row = expenses.rowByDescription(c.description);
      await expect(row).toHaveCount(1);
      await expect(row.locator('td').nth(0)).toHaveText(c.date);
      await expect(expenses.total).toHaveText(`Total: ${usd(base + Number(c.amount))}`);

      // Other months remain at the seed baseline
      for (const month of c.untouched) {
        await expenses.selectMonth(month);
        await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
        await expect(expenses.total).toHaveText(`Total: ${usd(base)}`);
      }
    });
  }

  for (const batch of CROSS_PERIOD_BATCHES) {
    test(`batch: ${batch.title} moves each month only by its own amount`, async () => {
      for (const p of batch.postings) {
        await expenses.addExpense({ description: p.description, amount: p.amount, date: p.date });
      }

      for (const p of batch.postings) {
        await expenses.selectMonth(p.month);
        await expect(expenses.rowByDescription(p.description)).toHaveCount(1);
        await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
        await expect(expenses.total).toHaveText(`Total: ${usd(base + Number(p.amount))}`);
      }
    });
  }

  for (const c of DESCRIPTION_SEARCH_CASES.filter((d) => d.verified)) {
    test(`search: ${c.title} finds the freshly posted line`, async () => {
      await expenses.addExpense({ description: c.description, amount: c.amount });

      await expenses.searchInput.fill(c.term);
      await expect(expenses.rows).toHaveCount(c.expectedRows);
      await expect(expenses.rowByDescription(c.description)).toHaveCount(1);
      await expect(expenses.total).toHaveText(`Total: ${usd(Number(c.amount))}`);
    });
  }
});
