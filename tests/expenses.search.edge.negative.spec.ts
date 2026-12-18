import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  EDGE_SEED,
  EDGE_SEARCH_SCENARIOS,
} from './data/expensesSearchEdgeScenarios';

/**
 * Negative paths for the edge-scenario datasets (companion to PR #147 happy paths).
 * Every case here is a search/filter that must find NOTHING.
 * Not executed when authored: expectations come from the dataset and ExpensesPage.
 */
const NEGATIVE_IDS = [
  'edge-dot-not-wildcard', // "." is literal, not a regex wildcard
  'edge-regex-metachar', // "(" must not throw nor match everything
  'edge-leading-space', // query is not trimmed (characterization)
  'edge-trailing-space', // query is not trimmed (characterization)
  'edge-housing-empty', // category filter with no QA rows
];

test.describe('Expenses — search edge negative paths (dataset driven)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    // Add the QA- rows through the UI so there is something that could wrongly match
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

  for (const s of EDGE_SEARCH_SCENARIOS.filter((x) => NEGATIVE_IDS.includes(x.id))) {
    test(`${s.id}: ${s.purpose}`, async () => {
      if (s.category) await expenses.categoryFilter.selectOption(s.category);
      await expenses.searchInput.fill(s.query);

      // Fails if the query is treated as a regex / trimmed / filter ignored:
      // a QA row would then remain visible.
      for (const d of s.expectHidden) {
        await expect(expenses.rowByDescription(d)).toHaveCount(0);
      }
      await expect(expenses.rows).toHaveCount(0);
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.transactionCount).toHaveText('0 transactions');
      await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    });
  }
});
