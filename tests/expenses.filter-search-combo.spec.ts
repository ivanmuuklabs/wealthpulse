import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_SEARCH_COMBO_SCENARIOS } from './data/expensesScenarios';

/**
 * Happy paths driven by FILTER_SEARCH_COMBO_SCENARIOS (PR #97 dataset).
 * Excluded on purpose because the dataset flags them as unverified:
 *  - combo-health-search-case (case-insensitive search assumed)
 *  - combo-search-no-match-in-filter (empty-state total text unverified)
 * Not executed when written.
 */
const VERIFIED_IDS = [
  'combo-food-own-filter',
  'combo-housing-own-filter',
  'combo-transport-search-unique',
  'combo-cross-category-hidden',
];

test.describe('Expenses — posted line under category filter and search (dataset)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const scenario of FILTER_SEARCH_COMBO_SCENARIOS.filter((s) => VERIFIED_IDS.includes(s.id))) {
    test(`${scenario.id}: ${scenario.purpose}`, async () => {
      await expenses.addExpense(scenario.input);

      await expenses.categoryFilter.selectOption(scenario.filterCategory);
      if (scenario.searchTerm) {
        await expenses.searchInput.fill(scenario.searchTerm);
      }

      // Row count and total must match the seed plus the posted amount.
      await expect(expenses.rows).toHaveCount(scenario.expectedRows);
      await expect(expenses.total).toHaveText(`Total: ${usd(scenario.expectedTotal)}`);

      // The posted line is visible only under its own category filter.
      const expectedVisible = scenario.filterCategory === scenario.input.category ? 1 : 0;
      await expect(expenses.rowByDescription(scenario.input.description)).toHaveCount(expectedVisible);
    });
  }
});
