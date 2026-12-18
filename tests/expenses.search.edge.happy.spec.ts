import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  EDGE_SEED,
  EDGE_SEARCH_SCENARIOS,
  SORT_TIE_SCENARIOS,
} from './data/expensesSearchEdgeScenarios';

/**
 * Happy paths for the edge-scenario datasets (PR #109). Only scenarios where a
 * search/filter finds rows are used here; "finds nothing" cases are negative tests.
 * Not executed when authored: expectations come from the dataset and ExpensesPage.
 */
const HAPPY_IDS = [
  'edge-literal-dot',
  'edge-uppercase-query',
  'edge-category-text',
  'edge-partial-date',
  'edge-singular-footer',
  'edge-twins-total',
];

test.describe('Expenses — search edge happy paths (dataset driven)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    // Add the QA- rows through the UI (default month is the one holding 2026-03 dates)
    for (const row of EDGE_SEED) {
      await expenses.addExpense({
        description: row.description,
        amount: row.amount,
        category: row.category as any,
        date: row.date,
      });
      await expect(expenses.rowByDescription(row.description)).toHaveCount(1);
    }
  });

  for (const s of EDGE_SEARCH_SCENARIOS.filter((x) => HAPPY_IDS.includes(x.id))) {
    test(`${s.id}: ${s.purpose}`, async () => {
      if (s.category) await expenses.categoryFilter.selectOption(s.category);
      await expenses.searchInput.fill(s.query);

      for (const d of s.expectVisible) {
        await expect(expenses.rowByDescription(d)).toHaveCount(1);
      }
      for (const d of s.expectHidden) {
        await expect(expenses.rowByDescription(d)).toHaveCount(0);
      }
      // Exact count/total only where the dataset says seeded rows cannot match
      if (s.exactCount !== undefined) {
        await expect(expenses.rows).toHaveCount(s.exactCount);
        await expect(expenses.transactionCount).toHaveText(
          `${s.exactCount} transaction${s.exactCount !== 1 ? 's' : ''}`,
        );
      }
      if (s.exactTotal !== undefined) {
        await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal)}`);
      }
    });
  }

  for (const s of SORT_TIE_SCENARIOS) {
    test(`${s.id}: ${s.purpose}`, async () => {
      await expenses.searchInput.fill(s.search);
      await expect(expenses.rows).toHaveCount(EDGE_SEED.length);
      for (let i = 0; i < s.clicks; i++) await expenses.sortBy(s.column);

      const order = (await expenses.rows.locator('td:nth-child(2)').allTextContents()).map((t) =>
        t.trim(),
      );
      const otherIdx = order.indexOf(s.other);
      const tiedIdx = s.tiedGroup.map((d) => order.indexOf(d));
      expect(otherIdx).toBeGreaterThanOrEqual(0);
      for (const i of tiedIdx) {
        expect(i).toBeGreaterThanOrEqual(0);
        if (s.otherPosition === 'after') expect(i).toBeLessThan(otherIdx);
        else expect(i).toBeGreaterThan(otherIdx);
      }
    });
  }
});
