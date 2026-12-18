import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_AFTER_ADD_SCENARIOS } from './data/expensesPeriodFilterScenarios';

/**
 * Negative tests for the filter-after-add flows described by
 * tests/data/expensesPeriodFilterScenarios.ts (PR #112): what must NOT appear
 * in a slice of the ledger after a line is added or rejected.
 * Expected values come from SEED (expensesSetup.ts) and the dataset.
 */
const scenario = (id: string) => {
  const s = FILTER_AFTER_ADD_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — negative filter-after-add scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a new Food line does not leak into the Housing subtotal', async () => {
    const s = scenario('faa-housing-excludes-other-category');
    await expenses.addExpense(s.added);
    await expect(expenses.rowByDescription(s.added.description)).toHaveCount(1);

    await expenses.categoryFilter.selectOption('Housing');

    await expect(expenses.rows).toHaveCount(SEED.byCategory.Housing.count);
    await expect(expenses.rowByDescription(s.added.description)).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Housing.total)}`);
  });

  test('searching the new line under a different category filter shows the empty state', async () => {
    const s = scenario('faa-food-search-new-line');
    await expenses.addExpense(s.added);

    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill(s.search);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a rejected add (empty description) does not change an active Food slice', async () => {
    await expenses.categoryFilter.selectOption('Food');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);

    await expenses.addExpense({ description: '', amount: '5', category: 'Food', date: '2026-03-28' });

    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
  });

  test('a rejected add (empty amount) does not change the filtered search result', async () => {
    await expenses.searchInput.fill('health');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Health.count);

    await expenses.addExpense({ description: 'Health', amount: '', category: 'Food' });

    // Neither the description-collision line nor a total change may appear
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Health.count);
    await expect(expenses.categoryCells).toHaveText([/Health$/, /Health$/]);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Health.total)}`);
  });

  test('a line added in Mar does not appear in Feb', async () => {
    const s = scenario('faa-food-subtotal');
    await expenses.selectMonth('Mar');
    await expenses.addExpense(s.added);
    await expect(expenses.rowByDescription(s.added.description)).toHaveCount(1);

    await expenses.selectMonth('Feb');

    await expect(expenses.rowByDescription(s.added.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
