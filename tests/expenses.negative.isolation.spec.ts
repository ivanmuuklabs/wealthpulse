import { test, expect } from '@playwright/test';
import { ExpensesPage, Month, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, kpiValue, SEED } from './helpers/expensesSetup';
import { INVALID_INPUT_SCENARIOS, PERIOD_SCENARIOS } from './data/expensesScenarios';
import {
  CROSS_PERIOD_ISOLATION_SCENARIOS,
  SORT_AFTER_POSTING_SCENARIOS,
} from './data/expensesSortReconcileScenarios';

/**
 * Negative tests for the datasets added in PR #107
 * (tests/data/expensesSortReconcileScenarios.ts): things that must NOT happen
 * after a posting. Not executed when written.
 */
const isolation = (id: string) => {
  const s = CROSS_PERIOD_ISOLATION_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown isolation scenario ${id}`);
  return s;
};

test.describe('Expenses — negative scenarios (isolation, sort, reconciliation)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  /** Other months must stay at the seeded baseline after a posting. */
  async function expectOtherMonthsUntouched(postedMonth: Month, expectedByMonth: Record<Month, { count: number; total: number }>) {
    for (const month of ['Jan', 'Feb', 'Mar'] as const) {
      if (month === postedMonth) continue;
      await expenses.selectMonth(month);
      await expect(expenses.rows).toHaveCount(expectedByMonth[month].count);
      await expect(expenses.total).toHaveText(`Total: ${usd(expectedByMonth[month].total)}`);
    }
  }

  test('a January posting must not leak into February or March', async () => {
    const s = isolation('iso-jan-only');
    await expenses.addExpense(s.posting);

    await expectOtherMonthsUntouched(s.postedMonth, s.expected);
    await expect(expenses.rowByDescription(s.posting.description)).toHaveCount(0);
  });

  test('a March 31 cut-off posting must not leak into January or February', async () => {
    const s = isolation('iso-mar-last-day');
    await expenses.addExpense(s.posting);

    await expectOtherMonthsUntouched(s.postedMonth, s.expected);
    await expect(expenses.rowByDescription(s.posting.description)).toHaveCount(0);
  });

  test('an out-of-range posting (April 2026) must not appear in any seeded period', async () => {
    const s = PERIOD_SCENARIOS.find((x) => x.id === 'per-after-range');
    if (!s) throw new Error('Unknown period scenario per-after-range');
    await expenses.addExpense(s.input);

    for (const month of ['Jan', 'Feb', 'Mar'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  });

  test('a huge posting must not be listed last on Amount sort, and sorting must not drop rows', async () => {
    const s = SORT_AFTER_POSTING_SCENARIOS.find((x) => x.id === 'sort-amount-desc-huge');
    if (!s) throw new Error('Unknown sort scenario sort-amount-desc-huge');
    await expenses.addExpense(s.postings[0]);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);

    await expenses.sortBy('Amount');

    await expect(expenses.amountCells.first()).toHaveText(s.expectedFirst);
    await expect(expenses.amountCells.last()).not.toHaveText(s.expectedFirst);
    await expect(expenses.amountCells.last()).toHaveText(s.expectedLast);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
  });

  test('a rejected posting must not change the Charts Total Spent or Transactions KPIs', async ({ page }) => {
    const input = INVALID_INPUT_SCENARIOS.find((x) => x.id === 'inv-empty-desc')?.input;
    if (!input) throw new Error('Unknown invalid scenario inv-empty-desc');
    await expenses.addExpense(input);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);

    await goToTab(page, 'Charts');

    await expect(kpiValue(page, 'Total Spent')).toHaveText(usd(SEED.totalPerMonth));
    await expect(kpiValue(page, 'Transactions')).toHaveText(String(SEED.transactionsPerMonth));
    await expect(kpiValue(page, 'Net Savings')).toHaveText(usd(SEED.monthlyIncome - SEED.totalPerMonth));
  });
});
