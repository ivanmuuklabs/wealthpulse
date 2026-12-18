import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  NEGATIVE_SEARCH_SCENARIOS,
  NEGATIVE_CATEGORY_SCENARIOS,
} from './data/expensesNegativeFilterScenarios';

/**
 * Five negative tests driven by the datasets added in PR #130.
 * They do not repeat the cases already in expenses.filter.sort.negative.spec.ts
 * (regex ".*", leading space, Housing+QA-, empty description/amount).
 * Statically written; not executed.
 */
test.describe('Expenses — negative datasets (PR #130)', () => {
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

  test('regex character class in search is treated literally', async () => {
    const s = search('neg-regex-class');
    await expenses.searchInput.fill(s.query);

    // Regression caught: search switched to RegExp -> "QA-[A-Z]" would match QA- rows
    await expectEmptyResult(FILTER_SEED.map((r) => r.description));
  });

  test('SQL-style wildcard in search is treated literally', async () => {
    const s = search('neg-sql-wildcard');
    await expenses.searchInput.fill(s.query);

    // Regression caught: "%" interpreted as a wildcard -> QA- rows would still show
    await expectEmptyResult(FILTER_SEED.map((r) => r.description));
  });

  test('markup in the search box is treated as text and the tab keeps working', async () => {
    const s = search('neg-markup');
    await expenses.searchInput.fill(s.query);

    // Regression caught: query rendered/evaluated as HTML or crashing the tab
    await expectEmptyResult(FILTER_SEED.map((r) => r.description));
    await expect(expenses.searchInput).toHaveValue(s.query);
  });

  test('date searched in a non-ISO format matches nothing', async () => {
    const s = search('neg-wrong-date-format');
    await expenses.searchInput.fill(s.query);

    // Regression caught: date text matching normalised to other formats -> QA-Beta (2026-03-20) would show
    await expectEmptyResult(['QA-Beta']);
  });

  test('Shopping category with a Food row search shows the empty state (AND semantics)', async () => {
    const s = category('negcat-shopping-alpha');
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query);

    // Regression caught: category and search ORed -> QA-Alpha would appear under Shopping
    await expectEmptyResult(s.expectHidden);
  });
});
