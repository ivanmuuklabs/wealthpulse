import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_SEED } from './data/expensesFilterSortScenarios';
import {
  SEARCH_EDGE_SCENARIOS,
  FILTERED_FLOAT_TOTAL_SCENARIO,
  FILTERED_MONTH_TOTAL_SCENARIO,
} from './data/expensesStateEdgeScenarios';

/**
 * Negative tests for the datasets added in tests/data/expensesStateEdgeScenarios.ts.
 * Expectations come from the dataset (derived from reading ExpensesTab); not executed
 * when written. All assertions target the uniquely tagged "QA-" rows added here.
 */
const countText = (n: number) => `${n} transaction${n === 1 ? '' : 's'}`;

const edge = (id: string) => {
  const s = SEARCH_EDGE_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown search edge scenario: ${id}`);
  return s;
};

test.describe('Expenses — negative search/filter state', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  async function addFilterSeed() {
    for (const input of FILTER_SEED) await expenses.addExpense(input);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + FILTER_SEED.length);
  }

  // Regression caught: the search being trimmed, so a leading space would wrongly match.
  test('search with a leading space is not trimmed and matches nothing', async () => {
    const s = edge('srch-leading-space');
    await addFilterSeed();
    await expenses.searchInput.fill(s.query);

    for (const d of s.expectHidden) await expect(expenses.rowByDescription(d)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText(countText(0));
  });

  // Regression caught: the query being interpreted as a regex/wildcard ("QA-.*" would match all QA rows).
  test('search treats regex characters literally and matches nothing', async () => {
    const s = edge('srch-regex-chars');
    await addFilterSeed();
    await expenses.searchInput.fill(s.query);

    for (const d of s.expectHidden) await expect(expenses.rowByDescription(d)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText(countText(0));
  });

  // Regression caught: the empty state getting stuck after a failed search.
  test('clearing a no-match search restores the hidden rows', async () => {
    const s = edge('srch-clear-restores');
    await addFilterSeed();
    await expenses.searchInput.fill(s.query);
    await expect(expenses.emptyState).toBeVisible();

    await expenses.searchInput.fill('');

    await expect(expenses.emptyState).toBeHidden();
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + FILTER_SEED.length);
  });

  // Regression caught: other months' matching rows leaking into the filtered footer.
  test('filtered footer of one month excludes matching rows from other months', async () => {
    const s = FILTERED_MONTH_TOTAL_SCENARIO;
    for (const input of s.inputs) {
      // Each row is added while its own month is selected, so it lands in that month
      const month = s.expected[s.inputs.indexOf(input)].month;
      await expenses.selectMonth(month);
      await expenses.addExpense(input);
    }

    await expenses.selectMonth('Mar');
    await expenses.searchInput.fill(s.search);

    await expect(expenses.rowByDescription('QA-Span Mar')).toHaveCount(1);
    await expect(expenses.rowByDescription('QA-Span Jan')).toHaveCount(0);
    await expect(expenses.rowByDescription('QA-Span Feb')).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText(countText(1));
    await expect(expenses.total).toHaveText(`Total: ${usd(33)}`);
  });

  // Regression caught: category filter ignored when combined with search, or float drift in the total.
  test('category filter excludes other-category matches from the filtered total', async () => {
    const s = FILTERED_FLOAT_TOTAL_SCENARIO;
    for (const input of s.inputs) await expenses.addExpense(input);

    await expenses.searchInput.fill(s.search);
    await expenses.categoryFilter.selectOption('Utilities');

    await expect(expenses.rowByDescription('QA-Cent C')).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText(countText(s.utilitiesOnly.count));
    await expect(expenses.total).toHaveText(`Total: ${usd(s.utilitiesOnly.total)}`);
  });
});
