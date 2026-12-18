import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { PERIOD_VIEW_SCENARIOS } from './data/expensesPeriodViewScenarios';
import type { PeriodFilterScenario } from './data/expensesPeriodFilterScenarios';

/**
 * Negative tests built on PERIOD_VIEW_SCENARIOS (PR #148). Each one asserts that
 * a posted line must NOT show up (or must not move the totals) in a view it does
 * not belong to. Expected values are derived from the seed (SEED) and the posted
 * amounts; the month/category/search/sort logic matches ExpensesTab in src/App.jsx.
 */
const scenario = (id: string): PeriodFilterScenario => {
  const s = PERIOD_VIEW_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

/** Posts every input line of a scenario (the form defaults to the Mar period). */
async function postInputs(expenses: ExpensesPage, s: PeriodFilterScenario) {
  for (const input of s.inputs) {
    await expenses.addExpense(input);
  }
}

test.describe('Expenses — period view negative scenarios (PR #148 dataset)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Regression caught: a Mar-dated line leaking into the Feb view.
  test('a Mar-dated Health line does not appear in Feb under the Health filter', async () => {
    const s = scenario('pv-mar-line-absent-in-feb');
    await postInputs(expenses, s);

    await expenses.selectMonth('Feb');
    await expenses.categoryFilter.selectOption('Health');

    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Regression caught: a Feb posting being counted in the Jan + Food view.
  test('a Feb Food posting does not appear in the Jan Food view', async () => {
    const s = scenario('pv-jan-line-in-jan-food');
    await postInputs(expenses, s);

    await expenses.selectMonth('Jan');
    await expenses.categoryFilter.selectOption('Food');

    await expect(expenses.rowByDescription('Feb groceries')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Regression caught: a pre-range (Dec 2025) line being shown in a seeded month.
  test('a Dec 2025 line is not shown in the Mar view with no category filter', async () => {
    const s = scenario('pv-before-range-date-under-all');
    await postInputs(expenses, s);

    await expenses.selectMonth('Mar');

    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Regression caught: search ignoring the selected period (finding a Feb line from Mar).
  test('searching for a Feb-only line from the Mar view shows the empty state', async () => {
    const s = scenario('pv-search-in-feb-food');
    await postInputs(expenses, s);

    // The posted line is dated Feb; stay in the Mar view.
    await expenses.selectMonth('Mar');
    await expenses.categoryFilter.selectOption(s.filterCategory);
    await expenses.searchInput.fill(s.searchTerm!);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Regression caught: the second Amount click not switching to ascending, leaving
  // the posted 35.50 line on top instead of the smallest seeded Transport line.
  test('Amount sorted ascending inside a filter does not keep the largest posted line on top', async () => {
    const s = scenario('pv-sort-amount-ascending-in-filter');
    await postInputs(expenses, s);

    await expenses.categoryFilter.selectOption(s.filterCategory);
    await expenses.sortBy('Amount');
    await expenses.sortBy('Amount');

    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.amountCells.first()).toHaveText(`-${usd(s.expectedFirstAmount!)}`);
    await expect(expenses.amountCells.first()).not.toHaveText(`-${usd(35.5)}`);
  });
});
