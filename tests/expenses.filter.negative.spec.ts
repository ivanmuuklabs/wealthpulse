import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  SEARCH_SCENARIOS,
  CATEGORY_FILTER_SCENARIOS,
  MONTH_ISOLATION_SCENARIOS,
} from './data/expensesFilterSortScenarios';
import type { Month } from './pages/ExpensesPage';

/**
 * Negative scenarios for the Expenses filter datasets: rows that must NOT show up.
 * All expectations use the unique "QA-" rows added here, since seeded rows are stubbed
 * (Math.random = 0) but unrelated to these descriptions.
 */
test.describe('Expenses — negative filter, search and month isolation', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    for (const row of FILTER_SEED) {
      await expenses.addExpense(row as Parameters<ExpensesPage['addExpense']>[0]);
    }
    // Sanity: all three added rows exist before any negative assertion
    await expenses.searchInput.fill('QA-');
    await expect(expenses.rows).toHaveCount(FILTER_SEED.length);
  });

  // Would fail if a non-matching query still returned rows or a non-zero total
  test('a search that matches nothing shows the empty state and a zero total', async () => {
    const s = SEARCH_SCENARIOS.find((x) => x.id === 'srch-no-match')!;
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Would fail if a date-text search leaked rows from other dates
  test('searching one row\'s date hides the rows with other dates', async () => {
    const s = SEARCH_SCENARIOS.find((x) => x.id === 'srch-by-date')!;
    await expenses.searchInput.fill(s.query);

    await expect(expenses.rowByDescription('QA-Beta')).toHaveCount(1);
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Would fail if the category filter did not exclude other categories
  test('the Shopping filter hides the Food rows', async () => {
    const s = CATEGORY_FILTER_SCENARIOS.find((x) => x.id === 'cat-shopping-only')!;
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query!);

    await expect(expenses.rows).toHaveCount(s.exactCount!);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal!)}`);
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Would fail if category and search were ORed instead of ANDed
  test('a search for a row in another category yields an empty result under the Food filter', async () => {
    const s = CATEGORY_FILTER_SCENARIOS.find((x) => x.id === 'cat-food-search-no-overlap')!;
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query!);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Would fail if a January row leaked into February or March
  test('a January expense is not visible in February or March', async () => {
    const s = MONTH_ISOLATION_SCENARIOS.find((x) => x.id === 'mon-jan-only')!;
    await expenses.addExpense(s.add as Parameters<ExpensesPage['addExpense']>[0]);

    for (const month of s.hiddenIn as Month[]) {
      await expenses.selectMonth(month);
      await expenses.searchInput.fill(s.add.description);
      await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);
      await expect(expenses.emptyState).toBeVisible();
    }
  });
});
