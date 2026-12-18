import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { INVALID_INPUT_SCENARIOS } from './data/expensesScenarios';

/**
 * Negative tests for the Expenses tab, driven by the invalid-input datasets
 * from tests/data/expensesScenarios.ts. Empty-field rejection is the app's
 * current control (handleAdd: `if (!fDesc || !fAmt) return;`).
 */
const scenario = (id: string) => {
  const s = INVALID_INPUT_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — negative scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('an empty description is rejected and nothing is posted', async () => {
    const { input } = scenario('inv-empty-desc');
    await expenses.addExpense(input);

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('an empty amount is rejected and nothing is posted', async () => {
    const { input } = scenario('inv-empty-amount');
    await expenses.addExpense(input);

    await expect(expenses.rowByDescription(input.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a form with both fields empty is rejected', async () => {
    await expenses.addExpense({ description: '', amount: '' });

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('searching for a non-existent description shows the empty state', async () => {
    await expenses.searchInput.fill('zzz-no-such-transaction');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  test('a boundary negative amount (-0.01) must not be posted', async () => {
    // Known gap (assumed policy, unconfirmed): handleAdd accepts negatives.
    // Passes while the gap exists; remove test.fail() once the app rejects it.
    test.fail(true, 'Known gap: handleAdd accepts negative amounts.');
    const { input } = scenario('inv-negative-cent');
    await expenses.addExpense(input);

    await expect(expenses.rowByDescription(input.description)).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
