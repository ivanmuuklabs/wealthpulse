import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  SEED_SEARCH_SCENARIOS,
  POSTED_SEARCH_SCENARIOS,
  SUBTOTAL_ISOLATION_SCENARIOS,
} from './data/expensesFilterSearchScenarios';

/**
 * Happy paths for combined category filter + search, consuming the datasets
 * added in PR #116. Only scenarios that return at least one row are used here;
 * empty-result / rejected-save scenarios belong to the negative specs.
 * Expected values are hand-computed in the dataset (Math.random stubbed to 0);
 * not executed when written.
 */
const seedHits = SEED_SEARCH_SCENARIOS.filter(
  // srch-single-space is a characterization of untrimmed search (policy unconfirmed): excluded.
  (s) => s.expectedCount > 0 && s.id !== 'srch-single-space',
);
const postedHits = POSTED_SEARCH_SCENARIOS.filter((s) => s.expectedCount > 0);

test.describe('Expenses — happy: filter and search combined', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const s of seedHits) {
    // Fails if filter + search stop returning the expected rows/total on the seed.
    test(`seed search: ${s.id} — ${s.purpose}`, async () => {
      if (s.categoryFilter !== 'All') await expenses.categoryFilter.selectOption(s.categoryFilter);
      await expenses.searchInput.fill(s.search);

      await expect(expenses.rows).toHaveCount(s.expectedCount);
      await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
    });
  }

  for (const s of postedHits) {
    // Fails if a newly posted expense is not found/isolated by filter + search.
    test(`posted search: ${s.id} — ${s.purpose}`, async () => {
      await expenses.addExpense(s.post!);
      if (s.categoryFilter !== 'All') await expenses.categoryFilter.selectOption(s.categoryFilter);
      await expenses.searchInput.fill(s.search);

      await expect(expenses.rows).toHaveCount(s.expectedCount);
      await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
    });
  }

  for (const s of SUBTOTAL_ISOLATION_SCENARIOS) {
    // Fails if posting in one category changes another category's count or subtotal.
    test(`subtotal isolation: ${s.id}`, async () => {
      await expenses.addExpense(s.post);
      for (const c of s.checks) {
        await expenses.categoryFilter.selectOption(c.filter);
        await expect(expenses.rows).toHaveCount(c.expectedCount);
        await expect(expenses.total).toHaveText(`Total: ${usd(c.expectedTotal)}`);
      }
    });
  }
});
