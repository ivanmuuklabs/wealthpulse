import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  SEARCH_SCENARIOS,
  SORT_SCENARIOS,
  MONTH_ISOLATION_SCENARIOS,
} from './data/expensesFilterSortScenarios';
import type { Month } from './pages/ExpensesPage';

/**
 * Additional negative scenarios complementing expenses.filter.happy.spec.ts and
 * expenses.filter.negative.spec.ts: rows/behaviors that must NOT occur.
 * Assertions only target the unique "QA-" rows added here.
 */
test.describe('Expenses — extra negative filter, sort and month isolation scenarios', () => {
  let expenses: ExpensesPage;

  const byId = <T extends { id: string }>(list: T[], id: string): T =>
    list.find((x) => x.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    for (const row of FILTER_SEED) {
      await expenses.addExpense(row as Parameters<ExpensesPage['addExpense']>[0]);
    }
    // Sanity: all three added rows exist before any negative assertion
    await expenses.searchInput.fill('QA-');
    await expect(expenses.rows).toHaveCount(FILTER_SEED.length);
  });

  // Would fail if a February row leaked into January or March
  test('a February expense is not visible in January or March', async () => {
    const s = byId(MONTH_ISOLATION_SCENARIOS, 'mon-feb-only');
    await expenses.addExpense(s.add as Parameters<ExpensesPage['addExpense']>[0]);

    for (const month of s.hiddenIn as Month[]) {
      await expenses.selectMonth(month);
      await expenses.searchInput.fill(s.add.description);
      await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);
      await expect(expenses.emptyState).toBeVisible();
    }
  });

  // Would fail if a March row leaked into January or February
  test('a March expense is not visible in January or February', async () => {
    const s = byId(MONTH_ISOLATION_SCENARIOS, 'mon-mar-only');
    await expenses.addExpense(s.add as Parameters<ExpensesPage['addExpense']>[0]);

    for (const month of s.hiddenIn as Month[]) {
      await expenses.selectMonth(month);
      await expenses.searchInput.fill(s.add.description);
      await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);
      await expect(expenses.emptyState).toBeVisible();
    }
  });

  // Would fail if a case-insensitive query returned rows beyond the one it names
  test('a lowercase query for one row hides the other QA rows', async () => {
    const s = byId(SEARCH_SCENARIOS, 'srch-case-insensitive');
    await expenses.searchInput.fill(s.query);

    await expect(expenses.rows).toHaveCount(s.exactCount!);
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
    await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal!)}`);
  });

  // Would fail if the category filter ignored the selection and still listed the QA rows
  test('the Housing filter shows no QA rows and a zero total', async () => {
    await expenses.categoryFilter.selectOption('Housing');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    for (const row of FILTER_SEED) {
      await expect(expenses.rowByDescription(row.description)).toHaveCount(0);
    }
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Would fail if sorting dropped or duplicated rows, or changed the filtered total
  test('sorting by amount keeps the same rows and the same total', async () => {
    const s = byId(SORT_SCENARIOS, 'sort-amount-desc');
    await expenses.sortBy(s.column);

    await expect(expenses.rows).toHaveCount(FILTER_SEED.length);
    for (const row of FILTER_SEED) {
      await expect(expenses.rowByDescription(row.description)).toHaveCount(1);
    }
    await expect(expenses.total).toHaveText(`Total: ${usd(360.49)}`);
  });
});
