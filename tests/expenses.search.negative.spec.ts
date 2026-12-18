import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  SEARCH_SCENARIOS,
  CROSS_PERIOD_SCENARIOS,
} from './data/expensesSearchSortScenarios';
import { DESCRIPTION_SCENARIOS } from './data/expensesScenarios';

/**
 * Negative paths for the search / period datasets added in PR #93.
 * Expectations derive from ExpensesTab in src/App.jsx as described in the dataset header
 * (plain substring match over description | category | date, applied on top of month + category).
 * NOT executed when written: verify on first run.
 */
test.describe('Expenses — search and period negative scenarios', () => {
  let expenses: ExpensesPage;

  const search = (id: string) => SEARCH_SCENARIOS.find((s) => s.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if search starts treating ".*" as a regex wildcard (it would match every row).
  test('search ".*" is not a wildcard: no rows, empty state, zero total', async () => {
    const s = search('srch-regex-wildcard-no-match');
    await expenses.searchInput.fill(s.query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if search switches to RegExp matching: "invoice.*final" would then hit "Invoice final".
  test('a regex pattern does not match a line it would match as a regex', async () => {
    const s = search('srch-regex-chars-literal');
    for (const line of s.seed!) await expenses.addExpense(line);
    await expect(expenses.rowByDescription('Invoice final')).toHaveCount(1);

    await expenses.searchInput.fill('invoice.*final');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if a line added to one month leaks into the other two periods.
  test('lines added to Jan, Feb and Mar do not appear in the other periods', async () => {
    for (const s of CROSS_PERIOD_SCENARIOS) await expenses.addExpense(s.input);

    for (const s of CROSS_PERIOD_SCENARIOS) {
      const others = (['Jan', 'Feb', 'Mar'] as const).filter((m) => m !== s.month);

      await expenses.selectMonth(s.month);
      await expect(expenses.rowByDescription(s.input.description)).toHaveCount(1);

      for (const month of others) {
        await expenses.selectMonth(month);
        await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
      }
    }

    // Each month holds only its own added line: 15 seeded + 1, total + $40.00
    for (const month of ['Jan', 'Feb', 'Mar'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.transactionCount).toHaveText(`${SEED.transactionsPerMonth + 1} transactions`);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth + 40)}`);
    }
  });

  // Fails if search ignores the selected period and returns a March line while viewing Feb.
  test('a line added in March is not found by search while viewing February', async () => {
    const s = search('srch-added-line-then-search');
    await expenses.addExpense(s.seed![0]);
    await expenses.selectMonth('Feb');
    await expenses.searchInput.fill(s.query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if the category filter is ignored when a search term also matches another category's line:
  // a Food line described "Health" must not appear under the Health filter.
  test('Health filter + search "health" excludes a Food line whose description is "Health"', async () => {
    const collision = DESCRIPTION_SCENARIOS.find((d) => d.id === 'desc-search-collision')!;
    await expenses.addExpense(collision.input);
    await expenses.categoryFilter.selectOption('Health');
    await expenses.searchInput.fill('health');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Health.count);
    await expect(expenses.rowByDescription('Health')).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Health.total)}`);
  });
});
