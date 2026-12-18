import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  SEARCH_FIELD_SCOPE_SCENARIOS,
  COMBINED_NEGATIVE_SCENARIOS,
} from './data/expensesFilterEdgeScenarios';

/**
 * Negative tests consuming tests/data/expensesFilterEdgeScenarios.ts (PR #159).
 * Only entries with non-null expectations are used. NOT executed when written:
 * expectations derive from the dataset header (search = plain substring over
 * description | category | date, on top of month + category) and the seeded baseline.
 */
test.describe('Expenses — search field scope and combined-filter negatives', () => {
  let expenses: ExpensesPage;

  const field = (id: string) => SEARCH_FIELD_SCOPE_SCENARIOS.find((s) => s.id === id)!;
  const combined = (id: string) => COMBINED_NEGATIVE_SCENARIOS.find((s) => s.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  /** Shared assertion: the search produced the empty state with zero total. */
  async function expectNoResults() {
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  }

  // Fails if the amount column becomes searchable ("1200" would match the Rent line).
  test('searching an amount ("1200") finds nothing: amount is not a searchable field', async () => {
    await expenses.searchInput.fill(field('fld-amount-not-searchable').query);
    await expectNoResults();
  });

  // Fails if search starts matching month names (dates are ISO, so "March" must not hit).
  test('searching a month name ("March") finds nothing', async () => {
    await expenses.searchInput.fill(field('fld-month-name-not-searchable').query);
    await expectNoResults();
  });

  // Fails if search ignores the selected period and matches January dates while viewing March.
  test('a January date fragment ("2026-01") finds nothing while viewing March', async () => {
    await expenses.searchInput.fill(field('fld-other-month-date-fragment').query);
    await expectNoResults();
  });

  // Fails if markup typed into search is interpreted instead of treated as plain text.
  test('markup in the search box ("<script>") is treated as text and finds nothing', async () => {
    await expenses.searchInput.fill(field('fld-html-query').query);
    await expectNoResults();
    // The page must remain usable: the input keeps the literal text.
    await expect(expenses.searchInput).toHaveValue('<script>');
  });

  // Fails if the category filter is ignored: Housing's "Rent" must not show under Food.
  test('Food filter + search "Rent" excludes the Housing line', async () => {
    const s = combined('cmbn-category-excludes-housing');
    await expenses.categoryFilter.selectOption(s.category!);
    await expenses.searchInput.fill(s.query);
    await expectNoResults();
    await expect(expenses.rowByDescription('Rent')).toHaveCount(0);
  });
});
