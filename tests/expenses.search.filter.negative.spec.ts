import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_SEED } from './data/expensesFilterSortScenarios';
import { NEGATIVE_SEARCH_SCENARIOS } from './data/expensesSearchFilterNegativeScenarios';

/**
 * Negative search/filter tests driven by tests/data/expensesSearchFilterNegativeScenarios.ts (PR #183).
 * Only "QA-" rows added in beforeEach are asserted as hidden. Not executed when written:
 * expectations derive from the dataset notes (search = untrimmed, literal, case-insensitive substring
 * over description/category/date, ANDed with the category filter).
 */
test.describe('Expenses — negative search and filter datasets', () => {
  let expenses: ExpensesPage;

  const scenario = (id: string) => NEGATIVE_SEARCH_SCENARIOS.find((x) => x.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    for (const input of FILTER_SEED) await expenses.addExpense(input);
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(1);
  });

  /** Asserts the listed QA rows are not shown. */
  async function expectQaHidden(ids: string[]) {
    for (const d of ids) await expect(expenses.rowByDescription(d)).toHaveCount(0);
  }

  // Fails if the app starts trimming the query
  test('search with a trailing space matches nothing (query is not trimmed)', async () => {
    const s = scenario('neg-trailing-space');
    await expenses.searchInput.fill(s.query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.exactCount!);
    await expectQaHidden(s.expectHidden);
  });

  // Fails if "%" is treated as a wildcard
  test('SQL wildcard "%" in search is literal and matches nothing', async () => {
    const s = scenario('neg-sql-like-wildcard');
    await expenses.searchInput.fill(s.query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.exactCount!);
    await expectQaHidden(s.expectHidden);
  });

  // Fails if the query is rendered as markup or matches the QA row
  test('HTML typed into search is treated as text and matches nothing', async ({ page }) => {
    const s = scenario('neg-html-query');
    await expenses.searchInput.fill(s.query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.exactCount!);
    await expect(page.locator('b', { hasText: 'QA-Alpha' })).toHaveCount(0);
    await expectQaHidden(s.expectHidden);
  });

  // Fails if the category filter is ignored when the search text matches another row's category
  test('category text search under a different category filter shows nothing', async () => {
    const s = scenario('neg-category-text-wrong-filter');
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expectQaHidden(s.expectHidden);
  });

  // Fails if a category with no QA rows still lists them
  test('Housing filter with a QA- search lists no rows', async () => {
    const s = scenario('neg-filter-without-rows');
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.exactCount!);
    await expectQaHidden(s.expectHidden);
  });
});
