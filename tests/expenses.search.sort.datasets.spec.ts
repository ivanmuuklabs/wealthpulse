import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  SEARCH_SCENARIOS,
  SORT_SCENARIOS,
  CROSS_PERIOD_SCENARIOS,
  COMBINED_FILTER_SCENARIOS,
} from './data/expensesSearchSortScenarios';

/**
 * Happy paths driven by tests/data/expensesSearchSortScenarios.ts.
 * Only entries with a definite expectation (no `note`, non-null expectedRows) are used.
 * Not executed when generated: verify in CI.
 */
test.describe('Expenses — search/sort/period/combined-filter datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Search: each query returns the expected rows and a reconciling footer total.
  for (const s of SEARCH_SCENARIOS.filter((x) => !x.note && x.expectedRows !== null)) {
    test(`search scenario ${s.id}: ${s.purpose}`, async () => {
      for (const line of s.seed ?? []) await expenses.addExpense(line);
      await expenses.searchInput.fill(s.query);
      await expect(expenses.rows).toHaveCount(s.expectedRows!);
      await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal!)}`);
      if (s.expectedRows === 0) await expect(expenses.emptyState).toBeVisible();
    });
  }

  // Sort: relative order of the distinctive seeded lines matches the dataset.
  for (const s of SORT_SCENARIOS) {
    test(`sort scenario ${s.id}: ${s.purpose}`, async () => {
      for (const line of s.seed) await expenses.addExpense(line);
      // Date is already newest-first by default, so its first header click flips to asc;
      // Amount/Category start unsorted-desc on the first click (see expenses.sorting.spec.ts).
      const clicks = s.column === 'Date' ? s.clicks - 1 : s.clicks;
      for (let i = 0; i < clicks; i++) await expenses.sortBy(s.column);

      await expect
        .poll(async () => {
          const descriptions = await expenses.rows.locator('td:nth-child(2)').allTextContents();
          const positions = s.expectedOrder.map((d) => descriptions.indexOf(d));
          const allFound = positions.every((p) => p >= 0);
          const ascending = positions.every((p, i) => i === 0 || p > positions[i - 1]);
          return allFound && ascending;
        })
        .toBe(true);
    });
  }

  // Cross-period: a line shows only in its own month; totals of other months are unchanged.
  for (const s of CROSS_PERIOD_SCENARIOS) {
    test(`cross-period scenario ${s.id}: ${s.purpose}`, async () => {
      await expenses.addExpense(s.input);
      for (const month of ['Jan', 'Feb', 'Mar'] as const) {
        await expenses.selectMonth(month);
        const own = month === s.month;
        await expect(expenses.rowByDescription(s.input.description)).toHaveCount(own ? 1 : 0);
        await expect(expenses.total).toHaveText(
          `Total: ${usd(SEED.totalPerMonth + (own ? Number(s.input.amount) : 0))}`,
        );
      }
    });
  }

  // Combined filters: category AND search AND period.
  test('combined scenario cmb-cat-and-search-hit: Food + "whole" keeps matching Food lines', async () => {
    const s = COMBINED_FILTER_SCENARIOS[0];
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
  });

  test('combined scenario cmb-cat-and-search-empty: Food + "rent" is empty', async () => {
    const s = COMBINED_FILTER_SCENARIOS[1];
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.expectedRows);
  });

  test('combined scenario cmb-added-line-category-collision: "health" matches description and category', async () => {
    const s = COMBINED_FILTER_SCENARIOS[2];
    await expenses.addExpense(s.seed!);
    await expenses.searchInput.fill(s.query);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal!)}`);
  });
});
