import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  SORT_FILTER_SEED,
  DECIMAL_SORT_SEED,
  SORT_SURVIVES_MONTH_CHANGE_SCENARIO,
} from './data/expensesSortFilterInteractionScenarios';

/**
 * Negative specs for PR #135 (tests/data/expensesSortFilterInteractionScenarios.ts).
 * They assert what must NOT appear when sort, category filter, search and month interact.
 * Only "QA-" tagged rows are asserted. Not executed when written: expectations rely on the
 * dataset's reading of the app (sort/search/filter are component state; amount sort is numeric).
 */
test.describe('Expenses — sort x filter negative cases', () => {
  let expenses: ExpensesPage;

  const descriptionCells = () => expenses.rows.locator('td:nth-child(2)');

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  async function addSeed(seed: typeof SORT_FILTER_SEED) {
    for (const input of seed) await expenses.addExpense(input);
  }

  test('Food filter with amount sort never lists the Shopping row', async () => {
    await addSeed(SORT_FILTER_SEED);
    await expenses.searchInput.fill('QA-Sf');
    await expenses.categoryFilter.selectOption('Food');
    await expenses.sortBy('Amount');

    await expect(expenses.rowByDescription('QA-Sf Shop')).toHaveCount(0);
    await expect(descriptionCells()).toHaveText(['QA-Sf High', 'QA-Sf Mid', 'QA-Sf Low']);
    // The 50.00 Shopping amount is excluded from the Food total (500 + 60 + 5)
    await expect(expenses.total).toHaveText(`Total: ${usd(565)}`);
  });

  test('Shopping filter with amount sort hides every Food row', async () => {
    await addSeed(SORT_FILTER_SEED);
    await expenses.searchInput.fill('QA-Sf');
    await expenses.categoryFilter.selectOption('Shopping');
    await expenses.sortBy('Amount');

    await expect(expenses.rows).toHaveCount(1);
    for (const d of ['QA-Sf Low', 'QA-Sf High', 'QA-Sf Mid']) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
    await expect(expenses.rowByDescription('QA-Sf Shop')).toHaveCount(1);
  });

  test('a search with no match shows the empty state even with a sort applied', async () => {
    await addSeed(SORT_FILTER_SEED);
    await expenses.sortBy('Amount');
    await expenses.searchInput.fill('QA-Sf zzz-no-match');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  test('March rows are not listed after switching to February with the same search', async () => {
    await addSeed(SORT_FILTER_SEED);
    await expenses.searchInput.fill('QA-Sf');
    await expenses.sortBy('Amount');
    await expect(expenses.rows).toHaveCount(SORT_FILTER_SEED.length);

    await expenses.selectMonth(SORT_SURVIVES_MONTH_CHANGE_SCENARIO.switchTo);

    for (const input of SORT_FILTER_SEED) {
      await expect(expenses.rowByDescription(input.description)).toHaveCount(0);
    }
  });

  test('amount sort is numeric: "2.00" is not placed first as a text sort would', async () => {
    await addSeed(DECIMAL_SORT_SEED);
    await expenses.searchInput.fill('QA-Dec');
    await expect(expenses.rows).toHaveCount(DECIMAL_SORT_SEED.length);
    await expenses.sortBy('Amount');

    await expect(descriptionCells().first()).not.toHaveText('QA-Dec Two');
    await expect(descriptionCells().last()).not.toHaveText('QA-Dec Twelve');
    await expect(descriptionCells().first()).toHaveText('QA-Dec Twelve');
  });
});
