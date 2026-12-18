import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  LITERAL_QUERY_NEGATIVES,
  OTHER_PERIOD_DATE_NEGATIVES,
  CATEGORY_SEARCH_MISMATCHES,
  INVALID_ADD_WITH_SEARCH,
  OUT_OF_RANGE_ADD_THEN_SEARCH,
} from './data/expensesFilterNegativeScenarios';

/**
 * Negative Expenses filter/search paths driven by tests/data/expensesFilterNegativeScenarios.ts (PR #207).
 * Basis: search is a case-insensitive substring match on description | category | date on top of
 * the selected month and category; handleAdd returns early on empty description/amount.
 * App source not re-read. Not executed: verify in CI.
 */
test.describe('Expenses — negative filter datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if any regex/glob/SQL metacharacter is interpreted instead of matched literally.
  test('metacharacter queries are matched literally and find nothing', async () => {
    for (const s of LITERAL_QUERY_NEGATIVES) {
      await expenses.searchInput.fill(s.query);
      await expect(expenses.emptyState, s.id).toBeVisible();
      await expect(expenses.rows, s.id).toHaveCount(s.expectedRows);
      await expect(expenses.total, s.id).toHaveText(`Total: ${usd(s.expectedTotal)}`);
    }
  });

  // Fails if search matches date fragments outside the selected period.
  test('date fragments of another period find nothing', async () => {
    for (const s of OTHER_PERIOD_DATE_NEGATIVES) {
      await expenses.selectMonth(s.month);
      await expenses.searchInput.fill(s.query);
      await expect(expenses.emptyState, s.id).toBeVisible();
      await expect(expenses.rows, s.id).toHaveCount(s.expectedRows);
    }
  });

  // Fails if the category filter is ignored when the search text belongs to another category.
  test('category filter + search text from another category is empty', async () => {
    for (const s of CATEGORY_SEARCH_MISMATCHES) {
      await expenses.categoryFilter.selectOption(s.category);
      await expenses.searchInput.fill(s.query);
      await expect(expenses.emptyState, s.id).toBeVisible();
      await expect(expenses.rows, s.id).toHaveCount(s.expectedRows);
      await expect(expenses.total, s.id).toHaveText(`Total: ${usd(0)}`);
    }
  });

  // Fails if an invalid add slips through (or resets results) while a search is active.
  test('invalid adds are rejected while a search is active: results unchanged', async () => {
    for (const s of INVALID_ADD_WITH_SEARCH) {
      await expenses.searchInput.fill(s.search);
      await expect(expenses.rows, s.id).toHaveCount(s.expectedRows);
      await expenses.addExpense(s.input);
      // form stays open, nothing created, results/total unchanged
      await expect(expenses.amountInput, s.id).toBeVisible();
      await expect(expenses.rows, s.id).toHaveCount(s.expectedRows);
      await expect(expenses.total, s.id).toHaveText(`Total: ${usd(s.expectedTotal)}`);
    }
  });

  // Fails if a line dated outside Jan–Mar becomes visible in any period when searched.
  test('out-of-range added lines stay invisible in every period', async () => {
    const s = OUT_OF_RANGE_ADD_THEN_SEARCH[0];
    await expenses.addExpense(s.input);
    await expenses.searchInput.fill(s.query);
    for (const month of s.months) {
      await expenses.selectMonth(month);
      await expect(expenses.rows, `${s.id} ${month}`).toHaveCount(s.expectedRows);
      await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    }
  });
});
