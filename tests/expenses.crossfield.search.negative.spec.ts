import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  CROSS_FIELD_EMPTY_SCENARIOS,
  CrossFieldSearchScenario,
} from './data/expensesCrossFieldSearchScenarios';

/**
 * Negative paths for the Expenses search box that must yield the empty state.
 * Datasets: tests/data/expensesCrossFieldSearchScenarios.ts (PR #181).
 * Behaviour (ExpensesTab, src/App.jsx): search matches description, category or date text only;
 * the amount is not searched; rows are month-scoped first; category filter and search are ANDed.
 * Not executed when written: statically authored.
 */
function scenario(id: string): CrossFieldSearchScenario {
  const s = CROSS_FIELD_EMPTY_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
}

test.describe('Expenses — negative: cross-field searches that match nothing', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    for (const input of FILTER_SEED) {
      await expenses.addExpense(input);
    }
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + FILTER_SEED.length);
  });

  /** Applies the scenario's category filter + query and asserts the deterministic empty state. */
  async function expectEmptyFor(s: CrossFieldSearchScenario) {
    if (s.category !== 'All') await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    for (const description of s.expectHidden) {
      await expect(expenses.rowByDescription(description)).toHaveCount(0);
    }
    await expect(expenses.transactionCount).toHaveText(`${s.exactCount} transactions`);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotal ?? 0)}`);
  }

  test('searching another month\'s date text does not show rows from the selected month', async () => {
    // Regression caught: month scoping removed/applied after search -> other-month rows leak in
    await expectEmptyFor(scenario('xfe-other-month-date'));
  });

  test('searching an amount value finds nothing because amounts are not searchable', async () => {
    // Regression caught: amount added to the search predicate -> QA-Beta (250.50) would appear
    await expectEmptyFor(scenario('xfe-amount-not-searchable'));
  });

  test('searching a currency-formatted amount finds nothing', async () => {
    // Regression caught: search runs against the formatted amount cell -> QA-Beta would appear
    await expectEmptyFor(scenario('xfe-currency-formatted'));
  });

  test('searching a category name with an extra letter finds nothing', async () => {
    // Regression caught: fuzzy/prefix matching introduced -> Food rows would appear for "foods"
    await expectEmptyFor(scenario('xfe-category-plural'));
  });

  test('a category word from another category under a category filter shows the empty state', async () => {
    // Regression caught: filter and search ORed instead of ANDed -> Food rows would appear under Shopping
    await expectEmptyFor(scenario('xfe-shopping-filter-food-word'));
  });
});
