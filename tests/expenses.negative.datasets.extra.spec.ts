import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  NEGATIVE_SEARCH_SCENARIOS,
  NEGATIVE_CATEGORY_SCENARIOS,
} from './data/expensesNegativeFilterScenarios';

/**
 * Five additional negative tests using dataset scenarios NOT covered by
 * expenses.negative.datasets.spec.ts (PR #173) or
 * expenses.filter.sort.negative.spec.ts:
 *   neg-regex-unbalanced, neg-regex-alternation, neg-inner-space,
 *   neg-long-query, negcat-food-beta.
 * Statically written; not executed.
 */
test.describe('Expenses — negative datasets, additional scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    for (const input of FILTER_SEED) {
      await expenses.addExpense(input);
    }
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + FILTER_SEED.length);
  });

  function search(id: string) {
    const s = NEGATIVE_SEARCH_SCENARIOS.find((x) => x.id === id);
    if (!s) throw new Error(`Unknown search scenario ${id}`);
    return s;
  }

  function category(id: string) {
    const s = NEGATIVE_CATEGORY_SCENARIOS.find((x) => x.id === id);
    if (!s) throw new Error(`Unknown category scenario ${id}`);
    return s;
  }

  async function expectEmptyResult(hidden: string[]) {
    await expect(expenses.emptyState).toBeVisible();
    for (const description of hidden) {
      await expect(expenses.rowByDescription(description)).toHaveCount(0);
    }
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  }

  test('unbalanced regex metacharacter in search does not crash the tab', async () => {
    const s = search('neg-regex-unbalanced');
    await expenses.searchInput.fill(s.query);

    // Regression caught: query passed to new RegExp("QA-(") -> throws and the tab breaks
    await expectEmptyResult(FILTER_SEED.map((r) => r.description));
    await expect(expenses.searchInput).toHaveValue(s.query);
  });

  test('regex alternation in search is treated literally', async () => {
    const s = search('neg-regex-alternation');
    await expenses.searchInput.fill(s.query);

    // Regression caught: "|" treated as OR -> QA-Alpha and QA-Beta would be listed
    await expectEmptyResult(FILTER_SEED.map((r) => r.description));
  });

  test('extra inner space in the search query breaks the match', async () => {
    const s = search('neg-inner-space');
    await expenses.searchInput.fill(s.query);

    // Regression caught: whitespace collapsed/ignored -> "QA- Alpha" would match QA-Alpha
    await expectEmptyResult(['QA-Alpha']);
  });

  test('300-character search query shows the empty state and keeps the footer intact', async () => {
    const s = search('neg-long-query');
    await expenses.searchInput.fill(s.query);

    // Regression caught: very long query throws / breaks layout instead of the empty state
    await expectEmptyResult(FILTER_SEED.map((r) => r.description));
    await expect(expenses.searchInput).toHaveValue(s.query);
  });

  test('Food category with a Shopping row search shows the empty state (AND semantics)', async () => {
    const s = category('negcat-food-beta');
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query);

    // Regression caught: category and search ORed -> QA-Beta would appear under Food
    await expectEmptyResult(s.expectHidden);
  });
});
