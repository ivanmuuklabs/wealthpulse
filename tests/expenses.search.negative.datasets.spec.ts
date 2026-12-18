import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { NEGATIVE_SEARCH_SCENARIOS } from './data/expensesSearchNegativeScenarios';

/**
 * Consumes five scenarios from tests/data/expensesSearchNegativeScenarios.ts (PR #185).
 * Basis: search is a literal substring match on description | category | date,
 * applied on top of the selected month/category. Not executed when generated: verify in CI.
 * Scenarios with unverified assumptions (e.g. nsrch-padded-query-no-trim) are intentionally excluded.
 */
const SELECTED_IDS = [
  'nsrch-regex-anchors', // fails if the query is interpreted as RegExp anchors
  'nsrch-regex-char-class', // fails if "[a-z]+" is treated as a character class
  'nsrch-sql-like-wildcards', // fails if "%" becomes a wildcard
  'nsrch-html-query', // fails if the query is injected into the DOM unescaped
  'nsrch-amount-not-searchable', // fails if amount is added to the searched fields
];

test.describe('Expenses — negative search datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const id of SELECTED_IDS) {
    const scenario = NEGATIVE_SEARCH_SCENARIOS.find((s) => s.id === id);
    if (!scenario) throw new Error(`Scenario ${id} not found in expensesSearchNegativeScenarios`);

    test(`${scenario.id}: ${scenario.purpose}`, async () => {
      await expenses.searchInput.fill(scenario.query);

      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.rows).toHaveCount(scenario.expectedRows);
      await expect(expenses.transactionCount).toHaveText('0 transactions');
      await expect(expenses.total).toHaveText(`Total: ${usd(scenario.expectedTotal)}`);
    });
  }
});
