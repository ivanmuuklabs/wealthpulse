import { test, expect } from '@playwright/test';
import { openExpensesSeeded } from './helpers/expensesSetup';
import { SEED } from './helpers/expensesSetup';
import { usd } from './pages/ExpensesPage';
import { INVALID_INPUT_SCENARIOS, BASELINE } from './data/expensesScenarios';
import { SORT_WITH_SLICE_SCENARIOS } from './data/expensesSortScenarios';

// Rejected inputs come from the shared dataset (postedToday === false).
const emptyDesc = INVALID_INPUT_SCENARIOS.find(s => s.id === 'inv-empty-desc')!;
const emptyAmount = INVALID_INPUT_SCENARIOS.find(s => s.id === 'inv-empty-amount')!;

// Seeded Mar view: 15 lines, $1,382.00 (Math.random stubbed to 0 in the helper).
test.describe('Expenses - negative scenarios', () => {
  // Negative Test 1 - empty description is rejected: no row is added
  test('saving an expense with an empty description does not add a row', async ({ page }) => {
    const { expenses } = await openExpensesSeeded(page);

    await expenses.addExpense(emptyDesc.input);

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  // Negative Test 2 - empty amount is rejected: no row is added
  test('saving an expense with an empty amount does not add a row', async ({ page }) => {
    const { expenses } = await openExpensesSeeded(page);

    await expenses.addExpense(emptyAmount.input);

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.rowByDescription(emptyAmount.input.description)).toHaveCount(0);
  });

  // Negative Test 3 - search with no match shows the empty state
  test('searching for a term that matches no transaction shows the empty state', async ({ page }) => {
    const { expenses } = await openExpensesSeeded(page);

    await expenses.searchInput.fill('zzz-no-such-transaction');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Negative Test 4 - sorting must not resurrect rows of an empty slice
  test('sorting a slice with no matches keeps the empty state', async ({ page }) => {
    const { expenses } = await openExpensesSeeded(page);

    await expenses.searchInput.fill('zzz-no-such-transaction');
    await expenses.sortBy('Amount');
    await expenses.sortBy('Amount');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Negative Test 5 - category filter + non-matching search is empty, even after sorting
  // (uses the Housing slice of SORT_WITH_SLICE_SCENARIOS: only 1 seeded Housing row,
  // so a "netflix" search must exclude it)
  test('Housing filter combined with a "netflix" search yields no rows', async ({ page }) => {
    const slice = SORT_WITH_SLICE_SCENARIOS.find(s => s.id === 'sws-persist-across-period')!;
    const { expenses } = await openExpensesSeeded(page);

    await expenses.categoryFilter.selectOption(slice.category);
    await expenses.searchInput.fill('netflix');
    await expenses.sortBy('Category');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    // Sanity: the seed baseline Housing spend is untouched by filtering
    expect(BASELINE.seededByCategory.Housing).toBe(1200);
  });
});
