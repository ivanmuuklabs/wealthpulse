import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { BOUNDARY_SCENARIOS } from './data/expensesBoundaryScenarios';

/**
 * Negative tests built on tests/data/expensesBoundaryScenarios.ts (PR #187).
 * Each test asserts that a posted line must NOT appear in a month/filter/search
 * view it does not belong to. Expected values come from the seed (Math.random
 * stubbed to 0) and the posted amounts, via the scenario's `views`.
 *
 * NOT executed when written. Out-of-range-date policy (prior-year case) is
 * unconfirmed; it assumes the "2026-MM" prefix match in the app.
 */
const scenario = (id: string) => {
  const s = BOUNDARY_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

const view = (s: ReturnType<typeof scenario>, month: 'Jan' | 'Feb' | 'Mar') => {
  const v = s.views.find((x) => x.month === month);
  if (!v) throw new Error(`Scenario ${s.id} has no ${month} view`);
  return v;
};

test.describe('Expenses — negative month-boundary scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a Jan 31 line is not counted in February', async () => {
    const s = scenario('bd-jan-last-day-stays-in-jan');
    await expenses.addExpense(s.inputs[0]);
    await expenses.selectMonth('Feb');
    const v = view(s, 'Feb');

    // Regression caught: month cut-off leaking the last day of Jan into Feb.
    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(v.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(v.expectedTotal)}`);
  });

  test('a Feb 28 line is not shown in March under the Food filter', async () => {
    const s = scenario('bd-feb-last-day-stays-in-feb');
    await expenses.addExpense(s.inputs[0]);
    await expenses.selectMonth('Mar');
    await expenses.categoryFilter.selectOption('Food');
    const v = view(s, 'Mar');

    // Regression caught: Feb cut-off day folded into March.
    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(v.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(v.expectedTotal)}`);
  });

  test('a Mar 1 line is not shown in February under the Transport filter', async () => {
    const s = scenario('bd-mar-first-day-not-in-feb');
    await expenses.addExpense(s.inputs[0]);
    await expenses.selectMonth('Feb');
    await expenses.categoryFilter.selectOption('Transport');
    const v = view(s, 'Feb');

    // Regression caught: first day of March counted in February.
    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(v.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(v.expectedTotal)}`);
  });

  test('a March 2025 line does not appear in March 2026 under the Food filter', async () => {
    const s = scenario('bd-prior-year-same-month-excluded');
    await expenses.addExpense(s.inputs[0]);
    await expenses.selectMonth('Mar');
    await expenses.categoryFilter.selectOption('Food');
    const v = view(s, 'Mar');

    // Regression caught: month filter ignoring the year.
    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(v.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(v.expectedTotal)}`);
  });

  test('searching a February description in March finds no rows', async () => {
    const s = scenario('bd-search-scoped-to-posted-month');
    await expenses.addExpense(s.inputs[0]); // Housing, 2026-02-05
    await expenses.selectMonth('Mar');
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill(s.views[1].searchTerm!);

    // Regression caught: search scanning all months instead of the selected one.
    // Total text for an empty result is unverified, so it is not asserted.
    await expect(expenses.rows).toHaveCount(s.views[1].expectedRows);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription(s.inputs[0].description)).toHaveCount(0);
  });
});
