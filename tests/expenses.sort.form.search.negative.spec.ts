import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  SORT_ACROSS_MONTH_SCENARIO,
  LITERAL_SEARCH_SCENARIOS,
  MONTH_SCOPE_OVER_SEARCH_SCENARIO,
} from './data/expensesSortFormSearchScenarios';

/**
 * Negative scenarios for the datasets in expensesSortFormSearchScenarios.ts.
 * Only unique "QA-" rows are asserted (seeded rows are irrelevant here).
 * Not executed when written; expectations follow the dataset comments.
 */
test.describe('Expenses — negative sort / search / month scope', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    for (const row of FILTER_SEED) {
      await expenses.addExpense(row);
    }
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(1);
  });

  // Negative 1 — "." is a literal character, not a regex wildcard.
  // Fails if search starts interpreting the query as a regular expression.
  test('search "qa.dot" does not match "QA-Dot" (dot is not a wildcard)', async () => {
    const s = LITERAL_SEARCH_SCENARIOS.find(x => x.id === 'lit-dot-not-wildcard')!;
    await expenses.addExpense(s.add);
    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(1);

    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.exactCount);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  // Negative 2 — a regex pattern like ".*" is not expanded to "match everything".
  // Fails if the query is treated as a regex (QA-Alpha/Beta/Gamma would show).
  test('search "QA-.*" matches no rows because regex is not interpreted', async () => {
    await expenses.searchInput.fill('QA-.*');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    for (const row of FILTER_SEED) {
      await expect(expenses.rowByDescription(row.description)).toHaveCount(0);
    }
  });

  // Negative 3 — a February row matching the search must not leak into March.
  // Fails if the month scope stops being applied before the search.
  test('a February row matching the search stays hidden while March is selected', async () => {
    const s = MONTH_SCOPE_OVER_SEARCH_SCENARIO;
    await expenses.addExpense(s.add);

    await expenses.searchInput.fill(s.query);

    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedCountInMarch);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toContainText('$0.00');
  });

  // Negative 4 — February rows must not appear in March after Mar -> Feb -> Mar with an active sort + search.
  // Fails if month switching pollutes the March list or resets the filtered set.
  test('February rows do not leak into March after switching months with sort active', async () => {
    const s = SORT_ACROSS_MONTH_SCENARIO;
    for (const extra of s.extras) {
      await expenses.addExpense(extra);
    }
    await expenses.searchInput.fill(s.search);
    for (const column of s.clicks) {
      await expenses.sortBy(column);
    }

    await expenses.selectMonth(s.otherMonth);
    await expect(expenses.rows).toHaveCount(s.expectedOrderInOtherMonth.length);
    // March QA- rows are hidden in February
    for (const row of FILTER_SEED) {
      await expect(expenses.rowByDescription(row.description)).toHaveCount(0);
    }

    await expenses.selectMonth('Mar');
    await expect(expenses.rows).toHaveCount(s.expectedOrderBackInMarch.length);
    for (const extra of s.extras) {
      await expect(expenses.rowByDescription(extra.description)).toHaveCount(0);
    }
  });

  // Negative 5 — a row without the search token is hidden even while a sort is active, but is not lost.
  // Fails if added rows bypass the active search when a sort is applied.
  test('a row without the "QA-" token added under an active sort stays hidden', async () => {
    await expenses.searchInput.fill('QA-');
    await expenses.sortBy('Amount');
    await expect(expenses.rows).toHaveCount(FILTER_SEED.length);

    await expenses.addExpense({
      description: 'NoToken Lunch',
      amount: '500.00',
      category: 'Food',
      date: '2026-03-10',
    });

    await expect(expenses.rowByDescription('NoToken Lunch')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(FILTER_SEED.length);

    // Not lost: visible once the search is changed to match it
    await expenses.searchInput.fill('NoToken');
    await expect(expenses.rowByDescription('NoToken Lunch')).toHaveCount(1);
  });
});
