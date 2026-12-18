import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_PERIOD_POSTING_SCENARIOS } from './data/expensesFilterPeriodPostingScenarios';

/**
 * Negative tests for lines posted with an explicit date and viewed through a
 * month selector + category filter. Reuses FILTER_PERIOD_POSTING_SCENARIOS (PR #121).
 * Expected values derive from SEED + posted amounts. NOT executed when authored.
 */
const scenario = (id: string) => {
  const s = FILTER_PERIOD_POSTING_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — period + category filter negatives', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if a Feb-dated line leaks into another month's Food view.
  test('a Feb-dated Food line does not appear in Mar under the Food filter', async () => {
    const s = scenario('fpp-food-feb-other-month');
    await expenses.addExpense(s.inputs[0]);
    await expenses.selectMonth(s.viewMonth);
    await expenses.categoryFilter.selectOption(s.filterCategory);

    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Fails if a Jan-dated line leaks into Feb's Shopping view.
  test('a Jan-dated Shopping line does not appear in Feb under the Shopping filter', async () => {
    const s = scenario('fpp-shopping-jan-other-month');
    await expenses.addExpense(s.inputs[0]);
    await expenses.selectMonth(s.viewMonth);
    await expenses.categoryFilter.selectOption(s.filterCategory);

    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Characterization of current behavior (desired policy unconfirmed, see dataset note).
  test('a Dec-2025 Health line is not counted in Mar under the Health filter', async () => {
    const s = scenario('fpp-out-of-range-date-hidden');
    await expenses.addExpense(s.inputs[0]);
    await expenses.selectMonth(s.viewMonth);
    await expenses.categoryFilter.selectOption(s.filterCategory);

    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Fails if the date-fragment search ignores the month selector / category filter.
  test('a date-fragment search for a different day shows the empty state inside month + filter', async () => {
    const s = scenario('fpp-transport-date-search-in-filter');
    await expenses.addExpense(s.inputs[0]);
    await expenses.selectMonth(s.viewMonth);
    await expenses.categoryFilter.selectOption(s.filterCategory);
    await expenses.searchInput.fill('02-27'); // no Feb Transport line is dated the 27th

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if postings are shown under a category filter they do not belong to.
  test('posted Utilities lines are hidden when the Food filter is applied', async () => {
    const s = scenario('fpp-utilities-two-postings');
    for (const input of s.inputs) await expenses.addExpense(input);
    await expenses.categoryFilter.selectOption('Food');

    for (const input of s.inputs) {
      await expect(expenses.rowByDescription(input.description)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
  });
});
