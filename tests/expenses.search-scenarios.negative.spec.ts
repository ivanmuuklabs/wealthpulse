import { test, expect } from '@playwright/test';
import { ExpensesPage, NewExpense, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  SEED_SEARCH_SCENARIOS,
  POSTED_SEARCH_SCENARIOS,
  REJECTED_SAVE_SCENARIOS,
} from './data/expensesFilterSearchScenarios';

/**
 * Negative tests driven by tests/data/expensesFilterSearchScenarios.ts (PR #116).
 * Expectations come from that dataset (derived from ExpensesTab and the seed).
 * Not executed when written. The empty-state footer total is intentionally not asserted.
 */
const byId = <T extends { id: string }>(list: readonly T[], id: string): T => {
  const found = list.find((s) => s.id === id);
  if (!found) throw new Error(`Scenario not found: ${id}`);
  return found;
};

test.describe('Expenses — negative: search scenarios dataset', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if search starts matching amounts ("40"), other-month dates or unknown text.
  test('searches that match nothing in the seed show the empty state', async () => {
    const noMatch = ['srch-no-match', 'srch-amount-not-searched', 'srch-other-month-date'].map((id) =>
      byId(SEED_SEARCH_SCENARIOS, id),
    );
    for (const s of noMatch) {
      await expenses.searchInput.fill(s.search);
      await expect(expenses.emptyState, s.id).toBeVisible();
      await expect(expenses.rows, s.id).toHaveCount(s.expectedCount);
    }
  });

  // Fails if the category filter is ignored when the search names another category.
  test('Food filter plus a "health" search intersects to nothing', async () => {
    const s = byId(SEED_SEARCH_SCENARIOS, 'srch-filter-conflict');
    await expenses.categoryFilter.selectOption(s.categoryFilter);
    await expenses.searchInput.fill(s.search);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.expectedCount);
  });

  // Fails if a Food row described "Health" leaks into the Health category filter.
  test('a Food row described "Health" is excluded under the Health filter', async () => {
    const s = byId(POSTED_SEARCH_SCENARIOS, 'post-collision-health');
    await expenses.addExpense(s.post as NewExpense);
    await expenses.categoryFilter.selectOption(s.categoryFilter);
    await expenses.searchInput.fill(s.search);

    await expect(expenses.rows).toHaveCount(s.expectedCount);
    await expect(expenses.categoryCells.filter({ hasText: 'Food' })).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  // Fails if a February-dated posting shows up in the March view.
  test('a February-dated posting is not found in the March view', async () => {
    const s = byId(POSTED_SEARCH_SCENARIOS, 'post-other-month');
    await expenses.addExpense(s.post as NewExpense);
    await expenses.searchInput.fill(s.search);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.expectedCount);
  });

  // Fails if a save with both fields empty adds a row or changes the ledger.
  test('a save with empty description and amount leaves the ledger unchanged', async () => {
    const s = byId(REJECTED_SAVE_SCENARIOS, 'rej-both-empty');
    await expenses.addExpense(s.input as NewExpense);

    await expect(expenses.rows).toHaveCount(s.expectedCount);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });
});
