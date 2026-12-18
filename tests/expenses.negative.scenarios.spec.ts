import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { INVALID_INPUT_SCENARIOS, PERIOD_SCENARIOS, BASELINE } from './data/expensesScenarios';

/**
 * Negative paths for the Expenses flow covered by the happy-path PR #80.
 * Only behaviour confirmed from handleAdd / getMonthTransactions in src/App.jsx is asserted:
 *  - handleAdd returns early when description or amount is empty (nothing is posted, form stays open)
 *  - the month filter only matches dates starting with `2026-0N` (N = 1..3)
 * Known gaps (negative/zero amounts, whitespace description) are intentionally NOT asserted here.
 */
test.describe('Expenses — negative scenarios', () => {
  let expenses: ExpensesPage;

  const invalid = (id: string) => INVALID_INPUT_SCENARIOS.find((s) => s.id === id)!;
  const period = (id: string) => PERIOD_SCENARIOS.find((s) => s.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if the app starts posting lines that have no description.
  test('empty description is rejected: no row added, form stays open', async () => {
    const s = invalid('inv-empty-desc');
    await expenses.addExpense(s.input);
    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.transactionCount).toHaveText(`${BASELINE.count} transactions`);
    await expect(expenses.total).toHaveText(`Total: ${usd(BASELINE.total)}`);
  });

  // Fails if the app starts posting lines that have no amount.
  test('empty amount is rejected: no row added, form stays open', async () => {
    const s = invalid('inv-empty-amount');
    await expenses.addExpense(s.input);
    await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    await expect(expenses.amountInput).toBeVisible();
    await expect(expenses.transactionCount).toHaveText(`${BASELINE.count} transactions`);
    await expect(expenses.total).toHaveText(`Total: ${usd(BASELINE.total)}`);
  });

  // Fails if a rejected submit leaks into another month.
  test('rejected submit leaves Jan and Feb untouched', async () => {
    await expenses.addExpense({ description: '', amount: '' });
    await expect(expenses.descriptionInput).toBeVisible();
    for (const month of ['Jan', 'Feb'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.transactionCount).toHaveText(`${BASELINE.count} transactions`);
      await expect(expenses.total).toHaveText(`Total: ${usd(BASELINE.total)}`);
    }
  });

  // Out-of-range dates (Dec 2025 / Apr 2026) and another year's March must not show in any period.
  // Fails if the month filter starts mixing years or out-of-range months into Jan-Mar 2026.
  for (const id of ['per-after-range', 'per-prior-year-same-month']) {
    test(`out-of-range date ${id} is not shown in any period`, async () => {
      const s = period(id);
      await expenses.addExpense(s.input);
      for (const month of ['Jan', 'Feb', 'Mar'] as const) {
        await expenses.selectMonth(month);
        await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
        await expect(expenses.transactionCount).toHaveText(`${BASELINE.count} transactions`);
        await expect(expenses.total).toHaveText(`Total: ${usd(BASELINE.total)}`);
      }
    });
  }

  // Fails if the search starts returning rows for text that matches nothing, or loses the empty state.
  test('search with no match shows the empty state', async () => {
    await expenses.searchInput.fill('zzz-no-such-transaction');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });
});
