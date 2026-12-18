import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_SEARCH_SCENARIOS } from './data/expensesFilterScenarios';

/**
 * Happy path: combining the category filter with search narrows the seeded
 * ledger to the expected lines and the footer total reconciles.
 * Consumes FILTER_SEARCH_SCENARIOS (tests/data/expensesFilterScenarios.ts).
 */
test.describe('Expenses — filter + search scenarios (seeded ledger)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const scenario of FILTER_SEARCH_SCENARIOS) {
    test(`${scenario.id}: ${scenario.category} + "${scenario.search}" -> ${scenario.expectedRows} row(s)`, async () => {
      await expenses.categoryFilter.selectOption(scenario.category);
      await expenses.searchInput.fill(scenario.search);

      // Row count and footer total must both match the scenario
      await expect(expenses.rows).toHaveCount(scenario.expectedRows);
      await expect(expenses.total).toHaveText(`Total: ${usd(scenario.expectedTotal)}`);

      if (scenario.expectedRows === 0) {
        await expect(expenses.emptyState).toBeVisible();
      }
    });
  }

  test('clearing search after a combined filter restores the category subtotal', async () => {
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill('Rent');
    await expect(expenses.rows).toHaveCount(1);

    await expenses.searchInput.fill('');
    await expect(expenses.rows).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(1200)}`);
  });
});
