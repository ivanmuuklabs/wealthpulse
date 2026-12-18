import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  SEARCH_SCENARIOS,
  CATEGORY_FILTER_SCENARIOS,
  SORT_SCENARIOS,
  MONTH_ISOLATION_SCENARIOS,
  MULTI_CATEGORY_TOTAL_SCENARIO,
} from './data/expensesFilterSortScenarios';
import type { Month } from './pages/ExpensesPage';

/**
 * Happy paths for the Expenses filter datasets: rows that MUST show up, in the right
 * order and with a reconciling footer. Counterpart of expenses.filter.negative.spec.ts.
 * Assertions target only the unique "QA-" rows added here (seeded rows are unrelated).
 */
test.describe('Expenses — happy filter, search, sort and month scenarios', () => {
  let expenses: ExpensesPage;

  const byId = <T extends { id: string }>(list: T[], id: string): T =>
    list.find((x) => x.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    for (const row of FILTER_SEED) {
      await expenses.addExpense(row as Parameters<ExpensesPage['addExpense']>[0]);
    }
  });

  // Would fail if the unique-token search missed a row or the footer did not follow the filter
  test('searching the unique token lists the three added rows with a reconciling total', async () => {
    const s = byId(SEARCH_SCENARIOS, 'srch-unique-token');
    await expenses.searchInput.fill(s.query);

    await expect(expenses.rows).toHaveCount(s.exactCount!);
    for (const d of s.expectVisible) {
      await expect(expenses.rowByDescription(d)).toHaveCount(1);
    }
    await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal!)}`);
  });

  // Would fail if search became case-sensitive
  test('search ignores case and shows only the matching row', async () => {
    const s = byId(SEARCH_SCENARIOS, 'srch-case-insensitive');
    await expenses.searchInput.fill(s.query);

    await expect(expenses.rows).toHaveCount(s.exactCount!);
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal!)}`);
  });

  // Would fail if date text were no longer searchable
  test('searching a date shows the row with that date', async () => {
    const s = byId(SEARCH_SCENARIOS, 'srch-by-date');
    await expenses.searchInput.fill(s.query);

    await expect(expenses.rowByDescription('QA-Beta')).toHaveCount(1);
    await expect(expenses.rows).toHaveCount(1);
  });

  // Would fail if category and search were not combined (AND)
  test('Food filter plus search shows only the Food rows with their total', async () => {
    const s = byId(CATEGORY_FILTER_SCENARIOS, 'cat-food-and-search');
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query!);

    await expect(expenses.rows).toHaveCount(s.exactCount!);
    for (const d of s.expectVisible) {
      await expect(expenses.rowByDescription(d)).toHaveCount(1);
    }
    await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal!)}`);
  });

  // Would fail if returning to All did not restore the rows
  test('switching the category filter back to All restores every row', async () => {
    const s = byId(CATEGORY_FILTER_SCENARIOS, 'cat-all-resets');
    await expenses.categoryFilter.selectOption('Shopping');
    await expenses.searchInput.fill(s.query!);
    await expect(expenses.rows).toHaveCount(1);

    await expenses.categoryFilter.selectOption(s.category);
    await expect(expenses.rows).toHaveCount(s.exactCount!);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal!)}`);
  });

  // Would fail if amount/date sorting produced the wrong order
  for (const id of ['sort-amount-desc', 'sort-amount-asc', 'sort-date-asc']) {
    const s = byId(SORT_SCENARIOS, id);
    test(`sort scenario ${s.id}: ${s.purpose}`, async () => {
      await expenses.searchInput.fill('QA-');
      await expect(expenses.rows).toHaveCount(FILTER_SEED.length);
      for (let i = 0; i < s.clicks; i++) {
        await expenses.sortBy(s.column);
      }
      await expect(expenses.rows.locator('td:nth-child(2)')).toHaveText(s.expectedOrder);
    });
  }

  // Would fail if a row did not appear under its own month
  for (const id of ['mon-feb-only', 'mon-mar-only']) {
    const s = byId(MONTH_ISOLATION_SCENARIOS, id);
    test(`month scenario ${s.id}: ${s.purpose}`, async () => {
      await expenses.addExpense(s.add as Parameters<ExpensesPage['addExpense']>[0]);
      await expenses.selectMonth(s.visibleIn as Month);
      await expenses.searchInput.fill(s.add.description);

      await expect(expenses.rowByDescription(s.add.description)).toHaveCount(1);
      await expect(expenses.total).toHaveText(`Total: ${usd(Number(s.add.amount))}`);
    });
  }

  // Would fail if the footer total drifted from the exact sum of multi-category rows
  test('multi-category postings add up exactly in the footer', async () => {
    const m = MULTI_CATEGORY_TOTAL_SCENARIO;
    for (const input of m.inputs) {
      await expenses.addExpense(input as Parameters<ExpensesPage['addExpense']>[0]);
    }
    await expenses.searchInput.fill('QA-Multi');

    await expect(expenses.rows).toHaveCount(m.expectedCount);
    await expect(expenses.total).toHaveText(`Total: ${usd(m.expectedTotal)}`);
  });
});
