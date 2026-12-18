import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  PERIOD_CATEGORY_SCENARIOS,
  FILTER_AFTER_ADD_SCENARIOS,
} from './data/expensesPeriodFilterScenarios';

/**
 * Happy paths driven by tests/data/expensesPeriodFilterScenarios.ts:
 *  1. every month x category slice shows the seeded subtotal;
 *  2. a line added through the form shows up in the category/search slices
 *     and moves the footer totals.
 */
test.describe('Expenses — period x category matrix', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const s of PERIOD_CATEGORY_SCENARIOS) {
    test(`${s.id}: ${s.purpose}`, async () => {
      await expenses.selectMonth(s.month);
      await expenses.categoryFilter.selectOption(s.category);

      // Regression caught: wrong rows/subtotal for a month/category combination
      await expect(expenses.rows).toHaveCount(s.expectedRows);
      await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
      await expect(expenses.dateCells).toHaveText(
        Array.from({ length: s.expectedRows }, () => new RegExp(`^${s.datePrefix}`)),
      );
    });
  }
});

test.describe('Expenses — filters after adding a line', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const s of FILTER_AFTER_ADD_SCENARIOS) {
    test(`${s.id}: ${s.purpose}`, async () => {
      await expenses.addExpense(s.added);
      // The new line is posted before slicing the ledger
      await expect(expenses.rowByDescription(s.added.description)).toHaveCount(1);

      await expenses.categoryFilter.selectOption(s.category);
      if (s.search) await expenses.searchInput.fill(s.search);

      // Regression caught: new line missing from / leaking into a slice, or total not moving
      await expect(expenses.rows).toHaveCount(s.expectedRows);
      await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
    });
  }
});
