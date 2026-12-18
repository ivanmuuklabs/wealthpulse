import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import type { Month } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  FILTER_PERSISTENCE_SCENARIOS,
  SEARCH_SEMANTICS_SCENARIOS,
  MONTH_BOUNDARY_SCENARIO,
  ALL_CATEGORIES_FILTER_SCENARIO,
} from './data/expensesCriticalExtraScenarios';

type AddArg = Parameters<ExpensesPage['addExpense']>[0];

/**
 * Negative scenarios for the datasets in expensesCriticalExtraScenarios.ts:
 * rows that must NOT be shown. Assertions target only the unique "QA-" rows added here
 * (seeded rows are deterministic but may share dates/categories).
 */
test.describe('Expenses — critical negative scenarios', () => {
  let expenses: ExpensesPage;

  const byId = <T extends { id: string }>(list: T[], id: string): T =>
    list.find((x) => x.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expenses.selectMonth('Mar');
  });

  // Would fail if the search built a RegExp from the query (then "aab" would match "(a+b)*")
  test('a query with regex characters does not match rows by regex semantics', async () => {
    const s = byId(SEARCH_SEMANTICS_SCENARIOS, 'srch-regex-chars-literal');
    for (const row of s.seed) await expenses.addExpense(row as AddArg);

    await expenses.searchInput.fill(s.query);

    for (const d of s.expectVisible) {
      await expect(expenses.rowByDescription(d)).toHaveCount(1);
    }
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(s.exactCount);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal)}`);
  });

  // Would fail if a partial date query also matched rows from other days
  test('a full-date query hides rows dated on a different day', async () => {
    const s = byId(SEARCH_SEMANTICS_SCENARIOS, 'srch-partial-date');
    for (const row of s.seed) await expenses.addExpense(row as AddArg);

    await expenses.searchInput.fill(s.query);

    // count/total are not assertable (seeded rows may share the date): visibility only
    for (const d of s.expectVisible) {
      await expect(expenses.rowByDescription(d)).toHaveCount(1);
    }
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Would fail if switching month reset the category filter / search and exposed other rows
  test('category filter and search stay active after switching month', async () => {
    const s = FILTER_PERSISTENCE_SCENARIOS[0];
    for (const row of s.seed) await expenses.addExpense(row as AddArg);

    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query);
    await expenses.selectMonth(s.switchTo as Month);

    for (const d of s.expectVisible) {
      await expect(expenses.rowByDescription(d)).toHaveCount(1);
    }
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(s.exactCount);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal)}`);
  });

  // Would fail if boundary-day rows landed in the adjacent month or leaked into its total
  test('boundary-day rows do not appear in the neighbouring month', async () => {
    const s = MONTH_BOUNDARY_SCENARIO;
    for (const row of s.seed) await expenses.addExpense(row as AddArg);
    await expenses.searchInput.fill('QA-Edge');

    const hiddenIn: Record<Month, string[]> = {
      Jan: ['QA-Edge Feb01', 'QA-Edge Feb28', 'QA-Edge Mar01'],
      Feb: ['QA-Edge Jan31', 'QA-Edge Mar01'],
      Mar: ['QA-Edge Jan31', 'QA-Edge Feb01', 'QA-Edge Feb28'],
    };
    for (const month of Object.keys(hiddenIn) as Month[]) {
      await expenses.selectMonth(month);
      for (const d of hiddenIn[month]) {
        await expect(expenses.rowByDescription(d)).toHaveCount(0);
      }
      await expect(expenses.rows).toHaveCount(s.visible[month].length);
      await expect(expenses.total).toHaveText(`Total: ${usd(s.totals[month])}`);
    }
  });

  // Would fail if the Housing filter also listed rows of the other 7 categories
  test('the Housing category filter hides the added rows of every other category', async () => {
    const s = ALL_CATEGORIES_FILTER_SCENARIO;
    for (const row of s.seed) await expenses.addExpense(row as AddArg);

    await expenses.searchInput.fill(s.query);
    await expenses.categoryFilter.selectOption('Housing');

    await expect(expenses.rows).toHaveCount(1);
    await expect(expenses.rowByDescription('QA-Cat Housing')).toHaveCount(1);
    for (const row of s.seed) {
      if (row.category === 'Housing') continue;
      await expect(expenses.rowByDescription(row.description)).toHaveCount(0);
    }
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedByCategory.Housing)}`);
  });
});
