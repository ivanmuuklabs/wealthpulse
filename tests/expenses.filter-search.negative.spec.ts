import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_SEARCH_COMBO_SCENARIOS, INVALID_INPUT_SCENARIOS } from './data/expensesScenarios';

/**
 * Negative tests for the filter+search combination dataset added in PR #97
 * (FILTER_SEARCH_COMBO_SCENARIOS). Each test checks that a valid posting does NOT
 * appear where it should not: under another category filter, or for a search term
 * that does not match. Not executed when written.
 */
const combo = (id: string) => {
  const s = FILTER_SEARCH_COMBO_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — negative filter and search combinations', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a posted Food line does not appear under a Utilities filter', async () => {
    const s = combo('combo-cross-category-hidden');
    await expenses.addExpense(s.input);

    await expenses.categoryFilter.selectOption(s.filterCategory);

    await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  test('a search matching the posted line shows the empty state when another category filter is active', async () => {
    const s = combo('combo-search-no-match-in-filter');
    await expenses.addExpense(s.input);

    await expenses.categoryFilter.selectOption(s.filterCategory);
    await expenses.searchInput.fill(s.searchTerm!);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.expectedRows);
  });

  test('a unique description is not found when searched under the wrong category filter', async () => {
    const s = combo('combo-transport-search-unique');
    await expenses.addExpense(s.input);

    // Transport holds the line, but the Health filter must exclude it even with a matching term.
    await expenses.categoryFilter.selectOption('Health');
    await expenses.searchInput.fill(s.searchTerm!);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
  });

  test('a search term that matches nothing hides every row in the own category filter and clearing it restores them', async () => {
    const s = combo('combo-food-own-filter');
    await expenses.addExpense(s.input);
    await expenses.categoryFilter.selectOption(s.filterCategory);
    await expect(expenses.rows).toHaveCount(s.expectedRows);

    await expenses.searchInput.fill('zzz-no-such-description');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);

    await expenses.searchInput.fill('');
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  test('a rejected save (empty description) leaves an active category filter unchanged', async () => {
    const invalid = INVALID_INPUT_SCENARIOS.find((x) => x.id === 'inv-empty-desc')!;
    await expenses.categoryFilter.selectOption('Food');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);

    await expenses.addExpense({ ...invalid.input, category: 'Food' });

    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
  });
});
