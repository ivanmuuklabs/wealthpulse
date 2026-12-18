import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  MID_MONTH_PERIOD_CASES,
  DESCRIPTION_SEARCH_CASES,
} from './data/expenses.critical.scenarios';

/**
 * Happy-path counterparts of expenses.negative.critical.spec.ts: the same datasets,
 * but the postings carry an amount and are accepted.
 * Only entries flagged `verified: true` are consumed (same convention as
 * expenses.scenarios.spec.ts). Not executed when written.
 */
test.describe('Expenses — critical datasets (happy paths)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const c of MID_MONTH_PERIOD_CASES.filter((p) => p.verified)) {
    test(`period: ${c.title} is listed in ${c.visibleIn} and leaves other months untouched`, async () => {
      await expenses.addExpense({ description: c.description, amount: c.amount, date: c.date });

      // Posted month shows the new line and moves by exactly its amount
      await expenses.selectMonth(c.visibleIn);
      const row = expenses.rowByDescription(c.description);
      await expect(row).toHaveCount(1);
      await expect(row.locator('td').nth(0)).toHaveText(c.date);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth + Number(c.amount))}`);

      // Other months stay at the seed baseline
      for (const month of c.untouched) {
        await expenses.selectMonth(month);
        await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
        await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
        await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
      }
    });
  }

  for (const c of DESCRIPTION_SEARCH_CASES.filter((d) => d.verified)) {
    test(`search: ${c.title} finds the posted line`, async () => {
      await expenses.addExpense({ description: c.description, amount: c.amount });
      await expect(expenses.rowByDescription(c.description)).toHaveCount(1);

      await expenses.searchInput.fill(c.term);

      await expect(expenses.rows).toHaveCount(c.expectedRows);
      await expect(expenses.rowByDescription(c.description)).toHaveCount(1);
      await expect(expenses.total).toHaveText(`Total: ${usd(Number(c.amount))}`);
    });
  }
});
