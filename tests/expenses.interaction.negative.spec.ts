import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  NUMERIC_SORT_SEED,
  NUMERIC_SORT_SCENARIOS,
  FILTER_PERSISTENCE_SCENARIO,
  ADD_HIDDEN_BY_FILTER_SCENARIO,
  SEARCH_VISIBILITY_SCENARIOS,
} from './data/expensesInteractionScenarios';

/**
 * Negative scenarios for tests/data/expensesInteractionScenarios.ts (PR #169):
 * rows that must NOT be visible, or orderings that must NOT happen.
 * Assertions only target the unique "QA-" rows because seeded rows are generic.
 */
test.describe('Expenses — negative interaction scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
  });

  // Would fail if amounts were sorted as text (9.50 would come before 100.00 in desc order)
  test('amount descending sort does not use text order', async () => {
    const s = NUMERIC_SORT_SCENARIOS.find((x) => x.id === 'num-amount-desc')!;
    for (const row of NUMERIC_SORT_SEED) await expenses.addExpense(row);
    await expenses.searchInput.fill(s.query);
    await expect(expenses.rows).toHaveCount(NUMERIC_SORT_SEED.length);

    await expenses.sortBy(s.column);

    // Numeric order puts the largest amount first; the smallest must not lead
    await expect(expenses.rows.first()).toContainText('QA-Num Big');
    await expect(expenses.rows.first()).not.toContainText('QA-Num Small');
    await expect(expenses.rows.last()).toContainText('QA-Num Small');
  });

  // Would fail if the month buttons reset the search or leaked the row into another month
  test('a search kept across a month switch shows no rows from the other month', async () => {
    const s = FILTER_PERSISTENCE_SCENARIO;
    await expenses.addExpense(s.add);
    await expenses.searchInput.fill(s.query);
    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(1);

    await expenses.selectMonth(s.otherMonth);

    await expect(expenses.searchInput).toHaveValue(s.query);
    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText(`${s.expectedInOther.count} transactions`);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedInOther.total)}`);
  });

  // Would fail if a new row ignored the active category filter
  test('a row added in another category stays hidden while the Shopping filter is active', async () => {
    const s = ADD_HIDDEN_BY_FILTER_SCENARIO;
    await expenses.categoryFilter.selectOption(s.activeCategory);
    await expenses.searchInput.fill(s.query);

    await expenses.addExpense(s.add);

    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedWhileFiltered.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedWhileFiltered.total)}`);

    // Sanity: the row was really saved and shows once the filter is cleared
    await expenses.categoryFilter.selectOption('All');
    await expect(expenses.rows).toHaveCount(s.expectedAfterAll.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedAfterAll.total)}`);
  });

  // Would fail if the category-text search matched rows of other categories
  test('searching a category name hides rows of other categories', async () => {
    const s = SEARCH_VISIBILITY_SCENARIOS.find((x) => x.id === 'srch-category-text')!;
    for (const row of s.seed) await expenses.addExpense(row);

    await expenses.searchInput.fill(s.query);

    for (const d of s.expectVisible) await expect(expenses.rowByDescription(d)).toHaveCount(1);
    for (const d of s.expectHidden) await expect(expenses.rowByDescription(d)).toHaveCount(0);
  });

  // Would fail if a partial date search matched dates outside the typed prefix
  test('a partial date search hides the row dated on the 20th', async () => {
    const s = SEARCH_VISIBILITY_SCENARIOS.find((x) => x.id === 'srch-partial-date')!;
    for (const row of s.seed) await expenses.addExpense(row);

    await expenses.searchInput.fill(s.query);

    for (const d of s.expectVisible) await expect(expenses.rowByDescription(d)).toHaveCount(1);
    for (const d of s.expectHidden) await expect(expenses.rowByDescription(d)).toHaveCount(0);
  });
});
