import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import { EDGE_SEED } from './data/expensesSearchEdgeScenarios';

/**
 * Additional negative paths complementing PR #211 (which covers dot-wildcard,
 * "(" metachar, leading/trailing space and the empty Housing filter).
 * These cover different inputs: unrelated text, ".*", an internal space,
 * a category/description mismatch and a non-matching date fragment.
 * Not executed when authored: expectations derive from the search semantics
 * documented in tests/data/expensesSearchEdgeScenarios.ts (literal, untrimmed
 * substring over description/category/date; category filter is ANDed).
 */
interface NegativeCase {
  id: string;
  purpose: string;
  category?: 'Food' | 'Shopping' | 'Housing' | 'Health' | 'Utilities';
  query: string;
  /** QA rows that must NOT be visible. */
  expectHidden: string[];
}

const ALL_QA = EDGE_SEED.map((r) => r.description);

const NEGATIVE_CASES: NegativeCase[] = [
  { id: 'neg-unrelated-text', purpose: 'text matching no description, category or date finds nothing', query: 'zzz-no-such-expense', expectHidden: ALL_QA },
  { id: 'neg-regex-star', purpose: '"QA-.*" is literal text, not a regex, so it matches nothing', query: 'QA-.*', expectHidden: ALL_QA },
  { id: 'neg-internal-space', purpose: 'an extra internal space ("QA- Plain") does not match "QA-Plain"', query: 'QA- Plain', expectHidden: ['QA-Plain'] },
  { id: 'neg-category-mismatch', purpose: 'Shopping filter AND "QA-Dot" search is empty: QA-Dot.Test is Utilities', category: 'Shopping', query: 'QA-Dot', expectHidden: ['QA-Dot.Test'] },
  { id: 'neg-date-fragment-mismatch', purpose: 'a date fragment no QA row has ("03-19") finds nothing', query: '03-19', expectHidden: ALL_QA },
];

test.describe('Expenses — additional search/filter negative paths', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    // Add QA- rows through the UI so there is something that could wrongly match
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

  for (const c of NEGATIVE_CASES) {
    test(`${c.id}: ${c.purpose}`, async () => {
      if (c.category) await expenses.categoryFilter.selectOption(c.category);
      await expenses.searchInput.fill(c.query);

      // Fails if the query were regex-interpreted, trimmed/normalized, or the
      // category filter ignored: a QA row would stay visible.
      for (const d of c.expectHidden) {
        await expect(expenses.rowByDescription(d)).toHaveCount(0);
      }
      await expect(expenses.rows).toHaveCount(0);
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.transactionCount).toHaveText('0 transactions');
      await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    });
  }
});
