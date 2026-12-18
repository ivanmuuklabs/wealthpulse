import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  ADD_UNDER_FILTER_SCENARIOS,
  SEARCH_VARIANT_SCENARIOS,
  FILTER_PERSISTENCE_SCENARIO,
} from './data/expensesStateInteractionScenarios';

/**
 * Negative scenarios for the Expenses filter/search state interactions.
 * Only unique "QA-" rows are asserted because the other seeded rows are deterministic
 * but irrelevant here. Data comes from expensesStateInteractionScenarios.ts.
 */
test.describe('Expenses — negative state interactions', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    for (const row of FILTER_SEED) {
      await expenses.addExpense(row);
    }
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(1);
  });

  const addNonMatching = ADD_UNDER_FILTER_SCENARIOS.find(s => s.id === 'add-nonmatching-category')!;
  const addNoToken = ADD_UNDER_FILTER_SCENARIOS.find(s => s.id === 'add-not-matching-search')!;
  const trailingSpace = SEARCH_VARIANT_SCENARIOS.find(s => s.id === 'srch-trailing-space')!;
  const emptyCategory = SEARCH_VARIANT_SCENARIOS.find(s => s.id === 'srch-category-empty')!;

  // Negative 1 — a row in another category is booked but hidden under an active category filter
  test('a Shopping row added under the Food filter stays hidden until All is chosen', async () => {
    await expenses.categoryFilter.selectOption(addNonMatching.filter.category);
    await expenses.searchInput.fill(addNonMatching.filter.query);
    await expect(expenses.rows).toHaveCount(addNonMatching.countBefore);

    await expenses.addExpense(addNonMatching.add);

    await expect(expenses.rowByDescription(addNonMatching.add.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(addNonMatching.countAfter);

    // The row was not lost: it appears once the category filter is cleared
    await expenses.categoryFilter.selectOption('All');
    await expect(expenses.rowByDescription(addNonMatching.add.description)).toHaveCount(1);
  });

  // Negative 2 — a row lacking the active search token is hidden even in the right category
  test('a Food row without the active search token is hidden under Food + "QA-"', async () => {
    await expenses.categoryFilter.selectOption(addNoToken.filter.category);
    await expenses.searchInput.fill(addNoToken.filter.query);
    await expect(expenses.rows).toHaveCount(addNoToken.countBefore);

    await expenses.addExpense(addNoToken.add);

    await expect(expenses.rowByDescription(addNoToken.add.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(addNoToken.countAfter);
  });

  // Negative 3 — search is not trimmed (characterization of current behaviour)
  test('a search with a trailing space matches nothing and shows the empty state', async () => {
    await expenses.searchInput.fill(trailingSpace.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  // Negative 4 — category with no matching QA rows yields the empty state
  test('Housing filter combined with "QA-" search shows no QA rows', async () => {
    await expenses.categoryFilter.selectOption(emptyCategory.category!);
    await expenses.searchInput.fill(emptyCategory.query);

    await expect(expenses.emptyState).toBeVisible();
    for (const description of emptyCategory.expectHidden) {
      await expect(expenses.rowByDescription(description)).toHaveCount(0);
    }
  });

  // Negative 5 — a persisted filter must not leak March rows into another month
  test('Shopping + "QA-" filter kept in Feb does not show March rows', async () => {
    const s = FILTER_PERSISTENCE_SCENARIO;
    await expenses.addExpense(s.extra);
    await expenses.categoryFilter.selectOption(s.filter.category);
    await expenses.searchInput.fill(s.filter.query);

    await expenses.selectMonth(s.otherMonth);

    await expect(expenses.rowByDescription(s.extra.description)).toHaveCount(1);
    for (const description of s.expectHiddenInOtherMonth) {
      await expect(expenses.rowByDescription(description)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(s.exactCountInOtherMonth);
  });
});
