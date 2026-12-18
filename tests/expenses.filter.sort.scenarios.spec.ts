import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  SEARCH_SCENARIOS,
  CATEGORY_FILTER_SCENARIOS,
  SORT_SCENARIOS,
  MONTH_ISOLATION_SCENARIOS,
  MULTI_CATEGORY_TOTAL_SCENARIO,
} from './data/expensesFilterSortScenarios';

/**
 * Happy paths driven by tests/data/expensesFilterSortScenarios.ts.
 * Every expectation targets the uniquely-tagged "QA-" rows added in each test,
 * because the seeded rows never contain that token.
 */
const countText = (n: number) => `${n} transaction${n === 1 ? '' : 's'}`;

test.describe('Expenses — search, filter, sort and month isolation from datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  /** Adds the shared three-row seed and waits until all of them are listed. */
  async function addFilterSeed() {
    for (const input of FILTER_SEED) {
      await expenses.addExpense(input);
    }
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + FILTER_SEED.length);
  }

  /** Descriptions column (2nd cell) of the visible rows, in display order. */
  const descriptionCells = () => expenses.rows.locator('td:nth-child(2)');

  for (const s of SEARCH_SCENARIOS) {
    test(`search scenario ${s.id}: ${s.purpose}`, async () => {
      await addFilterSeed();
      await expenses.searchInput.fill(s.query);

      for (const d of s.expectVisible) await expect(expenses.rowByDescription(d)).toHaveCount(1);
      for (const d of s.expectHidden) await expect(expenses.rowByDescription(d)).toHaveCount(0);
      if (s.expectVisible.length === 0) await expect(expenses.emptyState).toBeVisible();
      if (s.exactCount !== undefined) {
        await expect(expenses.transactionCount).toHaveText(countText(s.exactCount));
      }
      if (s.exactTotal !== undefined) {
        await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal)}`);
      }
    });
  }

  for (const s of CATEGORY_FILTER_SCENARIOS) {
    test(`category filter scenario ${s.id}: ${s.purpose}`, async () => {
      await addFilterSeed();
      await expenses.categoryFilter.selectOption(s.category);
      if (s.query) await expenses.searchInput.fill(s.query);

      for (const d of s.expectVisible) await expect(expenses.rowByDescription(d)).toHaveCount(1);
      for (const d of s.expectHidden) await expect(expenses.rowByDescription(d)).toHaveCount(0);
      if (s.exactCount !== undefined) {
        await expect(expenses.transactionCount).toHaveText(countText(s.exactCount));
      }
      if (s.exactTotal !== undefined) {
        await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal)}`);
      }
    });
  }

  for (const s of SORT_SCENARIOS) {
    test(`sort scenario ${s.id}: ${s.purpose}`, async () => {
      await addFilterSeed();
      // Narrow to the QA- rows so the order is independent of seeded data
      await expenses.searchInput.fill('QA-');
      await expect(expenses.rows).toHaveCount(FILTER_SEED.length);

      // The dataset's "default order" case uses 2 clicks on Date, which returns to newest-first
      for (let i = 0; i < s.clicks; i++) await expenses.sortBy(s.column);

      if (s.expectedOrder.length === FILTER_SEED.length) {
        await expect(descriptionCells()).toHaveText(s.expectedOrder);
      } else {
        // Partial expectation (ties unspecified): only the leading rows are asserted
        for (let i = 0; i < s.expectedOrder.length; i++) {
          await expect(descriptionCells().nth(i)).toHaveText(s.expectedOrder[i]);
        }
      }
    });
  }

  for (const s of MONTH_ISOLATION_SCENARIOS) {
    test(`month isolation scenario ${s.id}: ${s.purpose}`, async () => {
      await expenses.addExpense(s.add);

      await expenses.selectMonth(s.visibleIn);
      await expect(expenses.rowByDescription(s.add.description)).toHaveCount(1);

      for (const month of s.hiddenIn) {
        await expenses.selectMonth(month);
        await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);
      }
    });
  }

  test(`multi-category total ${MULTI_CATEGORY_TOTAL_SCENARIO.id}: footer equals the exact sum`, async () => {
    for (const input of MULTI_CATEGORY_TOTAL_SCENARIO.inputs) {
      await expenses.addExpense(input);
    }
    await expenses.searchInput.fill('QA-Multi');
    await expect(expenses.rows).toHaveCount(MULTI_CATEGORY_TOTAL_SCENARIO.expectedCount);
    await expect(expenses.transactionCount).toHaveText(
      countText(MULTI_CATEGORY_TOTAL_SCENARIO.expectedCount),
    );
    await expect(expenses.total).toHaveText(`Total: ${usd(MULTI_CATEGORY_TOTAL_SCENARIO.expectedTotal)}`);
  });
});
