import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  CROSS_CATEGORY_ABSENCE,
  NO_MATCH_SEARCHES,
  REJECTED_SAVES_UNDER_FILTER,
  FILTER_PLUS_SEARCH,
} from './data/expensesFilterSearchScenarios';

/**
 * Negative tests for PR #192 (tests/data/expensesFilterSearchScenarios.ts).
 * Each test consumes one entry of the dataset by id. Not executed when written;
 * uses only existing ExpensesPage members, openExpensesSeeded and SEED.
 */
const byId = <T extends { id: string }>(list: readonly T[], id: string): T => {
  const found = list.find((s) => s.id === id);
  if (!found) throw new Error(`Scenario "${id}" not found in dataset`);
  return found;
};

test.describe('Expenses — negative: PR #192 filter/search datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if a Food posting appears as a row or inflates the subtotal under the Entertainment filter.
  test('a posted Food expense is absent under the Entertainment filter', async () => {
    const s = byId(CROSS_CATEGORY_ABSENCE, 'xcat-food-not-in-entertainment');

    await expenses.addExpense(s.input);
    await expenses.categoryFilter.selectOption(s.filter);

    await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Fails if regex metacharacters are interpreted (match-all) or crash the search instead of matching nothing.
  test('a search with regex characters matches nothing and clearing restores the ledger', async () => {
    const s = byId(NO_MATCH_SEARCHES, 'nomatch-regex-chars');

    await expenses.searchInput.fill(s.term);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.expectedRows);

    await expenses.searchInput.fill('');
    await expect(expenses.rows).toHaveCount(s.restoredRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.restoredTotal)}`);
  });

  // Fails if an HTML-looking term is treated as markup/match-all rather than literal text.
  test('a search for "<script>" shows the empty state and no rows', async () => {
    const s = byId(NO_MATCH_SEARCHES, 'nomatch-html');

    await expenses.searchInput.fill(s.term);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if a save rejected for an empty amount under Transport adds a row or changes totals once back on All.
  test('a rejected empty-amount save under the Transport filter adds nothing', async () => {
    const s = byId(REJECTED_SAVES_UNDER_FILTER, 'rej-empty-amount-under-transport');

    await expenses.categoryFilter.selectOption(s.filter);
    await expenses.addExpense(s.input);
    await expenses.categoryFilter.selectOption('All');

    await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRowsAfterReturnToAll);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotalAfterReturnToAll)}`);
  });

  // Fails if search finds a Food posting while the Housing filter is active.
  test('a Food posting searched under the Housing filter is not found', async () => {
    const s = byId(FILTER_PLUS_SEARCH, 'fs-wrong-category');

    await expenses.addExpense(s.input);
    await expenses.categoryFilter.selectOption(s.filter);
    await expenses.searchInput.fill(s.term);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.expectedRows);
  });
});
