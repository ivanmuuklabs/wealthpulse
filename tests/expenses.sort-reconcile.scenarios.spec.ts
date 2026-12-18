import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, kpiValue, budgetCard, SEED } from './helpers/expensesSetup';
import {
  SORT_AFTER_POSTING_SCENARIOS,
  CROSS_PERIOD_ISOLATION_SCENARIOS,
  CROSS_TAB_RECONCILIATION_SCENARIOS,
} from './data/expensesSortReconcileScenarios';

/**
 * Happy-path specs driven by the datasets added in PR #107.
 * Deliberately skipped (unverified in the dataset notes):
 *  - sort-amount-tie-with-rent (tie order unverified)
 *  - xt-net-savings-negative (negative Net Savings formatting unverified)
 */
const UNVERIFIED_SORT = new Set(['sort-amount-tie-with-rent']);
const UNVERIFIED_XT = new Set(['xt-net-savings-negative']);

test.describe('Expenses — sort after extreme/boundary postings', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const s of SORT_AFTER_POSTING_SCENARIOS.filter((x) => !UNVERIFIED_SORT.has(x.id))) {
    test(`${s.id}: ${s.purpose}`, async () => {
      for (const p of s.postings) await expenses.addExpense(p);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + s.postings.length);

      for (let i = 0; i < s.clicks; i++) await expenses.sortBy(s.column);

      const cells = s.column === 'Amount' ? expenses.amountCells : expenses.dateCells;
      await expect(cells.first()).toHaveText(s.expectedFirst);
      await expect(cells.last()).toHaveText(s.expectedLast);
    });
  }
});

test.describe('Expenses — a posting only changes its own month', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const s of CROSS_PERIOD_ISOLATION_SCENARIOS) {
    test(`${s.id}: ${s.purpose}`, async () => {
      await expenses.addExpense(s.posting);

      for (const month of ['Jan', 'Feb', 'Mar'] as const) {
        await expenses.selectMonth(month);
        const { count, total } = s.expected[month];
        await expect(expenses.rows).toHaveCount(count);
        await expect(expenses.total).toHaveText(`Total: ${usd(total)}`);
      }
    });
  }
});

test.describe('Expenses — cross-tab reconciliation for awkward amounts', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const s of CROSS_TAB_RECONCILIATION_SCENARIOS.filter((x) => !UNVERIFIED_XT.has(x.id))) {
    test(`${s.id}: ${s.purpose}`, async ({ page }) => {
      await expenses.addExpense(s.posting);

      await goToTab(page, 'Charts');
      await expect(kpiValue(page, 'Total Spent')).toHaveText(usd(s.expectedChartsTotalSpent));
      await expect(kpiValue(page, 'Transactions')).toHaveText(String(s.expectedChartsTransactions));
      await expect(kpiValue(page, 'Net Savings')).toHaveText(usd(s.expectedNetSavings));

      await goToTab(page, 'Budgets');
      await expect(budgetCard(page, s.posting.category)).toContainText(
        `${usd(s.expectedCategorySpent)} of ${usd(s.expectedCategoryBudget)}`,
      );
    });
  }
});
