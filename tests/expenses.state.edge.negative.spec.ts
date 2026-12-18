import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_SEED } from './data/expensesFilterSortScenarios';
import { SEARCH_EDGE_SCENARIOS } from './data/expensesStateEdgeScenarios';

/**
 * Negative paths complementing expenses.state.edge.scenarios.spec.ts (PR #117).
 * Rows asserted are only "QA-" tagged rows added in each test.
 * Not executed when written: expectations derive from the dataset notes
 * (search = case-insensitive substring, NOT trimmed; category filter and search combine).
 */
test.describe('Expenses — negative search and filter cases', () => {
  let expenses: ExpensesPage;

  const scenario = (id: string) => SEARCH_EDGE_SCENARIOS.find((x) => x.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    for (const input of FILTER_SEED) await expenses.addExpense(input);
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(1);
  });

  // Fails if the app starts trimming the query
  test('search with a leading space matches nothing (query is not trimmed)', async () => {
    await expenses.searchInput.fill(scenario('srch-leading-space').query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    for (const d of ['QA-Alpha', 'QA-Beta', 'QA-Gamma']) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Fails if the query is interpreted as a regular expression
  test('search with regex metacharacters is literal and matches nothing', async () => {
    await expenses.searchInput.fill(scenario('srch-regex-chars').query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if unmatched text still lists rows
  test('search for a nonexistent term shows the empty state and no rows', async () => {
    await expenses.searchInput.fill(scenario('srch-clear-restores').query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if the category filter is ignored when a search also matches the row
  test('category filter excludes a search match from another category', async () => {
    // QA-Beta is a Shopping row; filtering by Food must hide it even though the search matches
    await expenses.categoryFilter.selectOption('Food');
    await expenses.searchInput.fill('QA-Beta');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription('QA-Beta')).toHaveCount(0);
  });

  // Fails if rows leak across months
  test('a row added in March is not listed after switching to February', async () => {
    await expenses.selectMonth('Feb');
    await expenses.searchInput.fill('QA-');
    await expect(expenses.emptyState).toBeVisible();
    for (const input of FILTER_SEED) {
      await expect(expenses.rowByDescription(input.description)).toHaveCount(0);
    }
  });
});
