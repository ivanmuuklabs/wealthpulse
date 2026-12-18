import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { PERIOD_FILTER_SCENARIOS } from './data/expensesPeriodFilterScenarios';

/**
 * Negative tests for the period + category filter + search combinations added in
 * tests/data/expensesPeriodFilterScenarios.ts (PR #123). Each test asserts that a
 * posted line must NOT show up in a view it does not belong to.
 *
 * Expected values come from the seed (Math.random stubbed to 0) and the posted
 * amounts; derived from src/App.jsx (getMonthTransactions filters by "2026-MM"
 * prefix; filtered list = category filter AND search on description/category/date).
 */
const scenario = (id: string) => {
  const s = PERIOD_FILTER_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — negative period/filter scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a February line does not leak into March under the Food filter', async () => {
    const s = scenario('pf-feb-line-absent-in-mar');
    await expenses.addExpense(s.inputs[0]); // dated 2026-02-10
    await expenses.selectMonth('Mar');
    await expenses.categoryFilter.selectOption('Food');

    // Regression caught: month filtering ignoring the posted date.
    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  test('an April line is not shown in March under the Food filter', async () => {
    const s = scenario('pf-out-of-range-date-under-filter');
    await expenses.addExpense(s.inputs[0]); // dated 2026-04-01
    await expenses.selectMonth('Mar');
    await expenses.categoryFilter.selectOption('Food');

    // Regression caught: out-of-range dates being folded into a seeded month.
    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  test('a Food line described "Health" is hidden under the Health filter', async () => {
    const s = scenario('pf-search-term-equals-category-excludes-other-filter');
    await expenses.addExpense(s.inputs[0]);
    await expenses.categoryFilter.selectOption(s.filterCategory);
    await expenses.searchInput.fill(s.searchTerm!);

    // Regression caught: search bypassing the category filter.
    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.categoryCells).toHaveText(['Health', 'Health'].map((c) => new RegExp(c)));
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  test('an April line does not appear in the March All Categories ledger', async () => {
    const s = scenario('pf-out-of-range-date-under-filter');
    await expenses.addExpense(s.inputs[0]);
    await expenses.selectMonth('Mar');

    // Regression caught: out-of-range line inflating the unfiltered month total.
    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a February Food line is hidden in February under the Transport filter', async () => {
    const s = scenario('pf-feb-food-own-filter');
    await expenses.addExpense(s.inputs[0]); // Food, 2026-02-10
    await expenses.selectMonth('Feb');
    await expenses.categoryFilter.selectOption('Transport');

    // Regression caught: category filter not applied to newly posted lines.
    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Transport.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Transport.total)}`);
  });
});
