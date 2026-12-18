import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  SPECIAL_CHARACTER_SEARCH_SCENARIOS,
  RECOVERY_SCENARIOS,
} from './data/expensesFilterNegativeScenarios';

/**
 * Negative tests driven by the datasets added in PR #141.
 * The Expenses search is a plain, case-insensitive substring match on
 * description / category / date (src/App.jsx), so regex, markup and quote
 * characters are literal text and match no seeded line.
 */
test.describe('Expenses — special-character search and recovery (seeded ledger)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // 4 tests. Fails if the search were evaluated as regex/HTML, crashed the ledger,
  // or left stale rows / a stale total after a no-hit search.
  for (const scenario of SPECIAL_CHARACTER_SEARCH_SCENARIOS) {
    test(`${scenario.id}: ${scenario.purpose}`, async () => {
      await expenses.searchInput.fill(scenario.search);

      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.rows).toHaveCount(scenario.expectedRows);
      await expect(expenses.transactionCount).toHaveText('0 transactions');
      await expect(expenses.total).toHaveText(`Total: ${usd(scenario.expectedTotal)}`);
    });
  }

  // 1 test. Fails if clearing the search after an empty result does not restore
  // the category subtotal (stale empty state or $0.00 total).
  test('rec-clear-search-subs: clearing a no-hit search restores the Subscriptions subtotal', async () => {
    const scenario = RECOVERY_SCENARIOS.find((s) => s.id === 'rec-clear-search-subs')!;

    await expenses.categoryFilter.selectOption(scenario.start.category);
    await expenses.searchInput.fill(scenario.start.search);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);

    await expenses.searchInput.fill(scenario.fix.search ?? '');

    await expect(expenses.emptyState).toBeHidden();
    await expect(expenses.rows).toHaveCount(scenario.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(scenario.expectedTotal)}`);
  });
});
