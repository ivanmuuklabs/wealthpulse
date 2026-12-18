import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  EDGE_SEED,
  EDGE_SEARCH_SCENARIOS,
  FILTER_PERSISTENCE_SCENARIOS,
} from './data/expensesSearchEdgeScenarios';

/**
 * Negative scenarios built on expensesSearchEdgeScenarios.ts: queries and filters
 * that must NOT return the "QA-" rows. Not executed when written.
 */
test.describe('Expenses — negative search and filter edge cases', () => {
  let expenses: ExpensesPage;

  const scenario = (id: string) => EDGE_SEARCH_SCENARIOS.find((s) => s.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    for (const row of EDGE_SEED) {
      await expenses.addExpense(row as Parameters<ExpensesPage['addExpense']>[0]);
    }
    // Sanity: every seeded QA row exists before any negative assertion
    await expenses.searchInput.fill('QA-');
    await expect(expenses.rows).toHaveCount(EDGE_SEED.length);
  });

  // Would fail if the search treated "." as a regex wildcard
  test('a dot in the query is literal, so "QA-D.t" matches nothing', async () => {
    const s = scenario('edge-dot-not-wildcard');
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Would fail if an unbalanced "(" threw (blank screen) or was treated as a regex group
  test('a regex metacharacter query "QA-(" shows the empty state without breaking the page', async () => {
    const s = scenario('edge-regex-metachar');
    await expenses.searchInput.fill(s.query);

    await expect(expenses.heading).toBeVisible();
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  // Characterization: would fail if the query started being trimmed (policy unconfirmed)
  test('a query with a leading space does not match "QA-Plain"', async () => {
    const s = scenario('edge-leading-space');
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription('QA-Plain')).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  // Would fail if the category filter were ignored when it has no matching rows
  test('the Housing filter with the "QA-" search hides every QA row', async () => {
    const s = scenario('edge-housing-empty');
    await expenses.categoryFilter.selectOption(s.category!);
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Would fail if a row not matching the active Food filter showed up after switching month.
  // Persistence of filters across months is inferred from source, unverified in a browser.
  test('a Shopping row added in Feb stays hidden under the persisted Food filter', async () => {
    const s = FILTER_PERSISTENCE_SCENARIOS.find((x) => x.id === 'persist-filter-hides-nonmatching-row')!;
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query);

    await expenses.selectMonth(s.addMonth);
    await expect(expenses.categoryFilter).toHaveValue(s.expectCategoryAfterSwitch);
    await expect(expenses.searchInput).toHaveValue(s.expectQueryAfterSwitch);

    await expenses.addExpense(s.add as Parameters<ExpensesPage['addExpense']>[0]);

    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);
  });
});
