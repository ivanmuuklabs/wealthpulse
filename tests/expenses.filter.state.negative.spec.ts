import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  CATEGORY_ADD_SCENARIOS,
  DATE_SEARCH_PERIOD_SCENARIOS,
  OUT_OF_RANGE_SEARCH_SCENARIOS,
  EMPTY_STATE_ROUND_TRIP,
} from './data/expensesFilterStateScenarios';

/**
 * Negative paths for the datasets added in PR #155 (filter state, date search, out-of-range lines).
 * Expectations come from the dataset file, which is derived from ExpensesTab source (not executed
 * when written). Scenarios carrying a `note` rely on derived assumptions; confirm in a CI run.
 */
test.describe('Expenses — filter-state negative scenarios', () => {
  let expenses: ExpensesPage;

  const catAdd = (id: string) => CATEGORY_ADD_SCENARIOS.find((s) => s.id === id)!;
  const dateSearch = (id: string) => DATE_SEARCH_PERIOD_SCENARIOS.find((s) => s.id === id)!;
  const outOfRange = (id: string) => OUT_OF_RANGE_SEARCH_SCENARIOS.find((s) => s.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if the category filter starts showing lines of another category after an add.
  test('line added in another category stays hidden under the Food filter', async () => {
    const s = catAdd('catadd-other-category-hidden');
    await expenses.categoryFilter.selectOption(s.filter);
    await expect(expenses.rows).toHaveCount(2);

    await expenses.addExpense(s.seed[0]);

    await expect(expenses.rowByDescription(s.seed[0].description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Fails if the month filter stops being applied before the text search.
  test('date-prefix search for another month finds nothing in January', async () => {
    const s = dateSearch('dsp-other-month-prefix');
    await expenses.selectMonth(s.month);
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Fails if an April 2026 line leaks into a period when it is searched for.
  test('April line is not found by search in March', async () => {
    const s = outOfRange('oor-april-search');
    await expenses.addExpense(s.seed);
    await expenses.selectMonth(s.month);
    await expenses.searchInput.fill(s.query);

    await expect(expenses.rowByDescription(s.seed.description)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Fails if a March 2025 line is shown under March 2026 (derived from the hardcoded "2026-" prefix).
  test('prior-year March line is not found by search in March 2026', async () => {
    const s = outOfRange('oor-prior-year-march');
    await expenses.addExpense(s.seed);
    await expenses.selectMonth(s.month);
    await expenses.searchInput.fill(s.query);

    await expect(expenses.rowByDescription(s.seed.description)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  // Fails if a no-match search leaves stale rows, or clearing it does not restore the full month.
  test('no-match search empties the table and clearing it restores the month', async () => {
    const s = EMPTY_STATE_ROUND_TRIP;
    await expenses.searchInput.fill(s.query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.emptyRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.emptyTotal)}`);

    await expenses.searchInput.fill('');
    await expect(expenses.emptyState).toBeHidden();
    await expect(expenses.rows).toHaveCount(s.restoredRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.restoredTotal)}`);
  });
});
