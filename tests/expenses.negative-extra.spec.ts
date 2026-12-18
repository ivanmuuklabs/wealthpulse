import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { INVALID_INPUT_SCENARIOS } from './data/expensesScenarios';

/**
 * Additional negative tests complementing tests/expenses.negative.spec.ts.
 * They cover INVALID_INPUT_SCENARIOS rows not used there (inv-negative, inv-zero,
 * inv-whitespace-desc) plus a combined category-filter + search empty state.
 *
 * Tests 1-3 assert the DESIRED policy (reject), which is assumed/unconfirmed.
 * handleAdd in src/App.jsx currently accepts these inputs, so they are marked
 * test.fail(): they "pass" while the gap exists and will flag (unexpected pass)
 * once the app rejects the input, at which point remove test.fail().
 */
const scenario = (id: string) => {
  const s = INVALID_INPUT_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — negative scenarios (extended)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a negative amount (-50) must not be posted', async () => {
    test.fail(true, 'Known gap: handleAdd accepts negative amounts (assumed policy).');
    const { input } = scenario('inv-negative');
    await expenses.addExpense(input);

    await expect(expenses.rowByDescription(input.description)).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a zero amount must not be posted', async () => {
    test.fail(true, 'Known gap: handleAdd accepts zero amounts (assumed policy).');
    const { input } = scenario('inv-zero');
    await expenses.addExpense(input);

    await expect(expenses.rowByDescription(input.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a whitespace-only description must not be posted', async () => {
    test.fail(true, 'Known gap: description is not trimmed in handleAdd.');
    const { input } = scenario('inv-whitespace-desc');
    await expenses.addExpense(input);

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a rejected save does not change the ledger when retried with the same invalid input', async () => {
    // Current, documented control: empty description is rejected (inv-empty-desc).
    const { input } = scenario('inv-empty-desc');
    await expenses.addExpense(input);
    await expenses.addExpense(input);

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a search that matches only another category shows the empty state under a category filter', async () => {
    // Seeded Housing rows exist, but the Food filter excludes them.
    await expenses.categoryFilter.selectOption('Food');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);

    await expenses.searchInput.fill('Housing');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });
});
