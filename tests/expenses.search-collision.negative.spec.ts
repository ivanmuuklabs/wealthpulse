import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  POSTED_COLLISION_SCENARIOS,
  SEED_SEARCH_COLLISION_SCENARIOS,
} from './data/expensesSearchCollisionScenarios';

/**
 * Negative tests built on the datasets of PR #213: a search term that collides
 * with text from another field/category must NOT leak rows into the wrong slice.
 * Expected values come from the scenario data (hand-derived, see that file).
 * Not executed when written.
 */
const posted = (id: string) => {
  const s = POSTED_COLLISION_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown posted scenario: ${id}`);
  return s;
};
const seedSearch = (id: string) => {
  const s = SEED_SEARCH_COLLISION_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown seed scenario: ${id}`);
  return s;
};

test.describe('Expenses — negative: search term collisions', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if a Food line described "Netflix" is counted in the Subscriptions slice.
  test('a Food line described "Netflix" is excluded by the Subscriptions filter', async () => {
    const s = posted('pc-seeded-description-other-category');
    await expenses.addExpense(s.posted);

    await expenses.categoryFilter.selectOption('Subscriptions');
    await expenses.searchInput.fill(s.search);

    const expected = s.byFilter.Subscriptions!;
    await expect(expenses.rows).toHaveCount(expected.rows);
    await expect(expenses.total).toHaveText(`Total: ${usd(expected.total)}`);
    await expect(expenses.categoryCells).toHaveText([/Subscriptions$/, /Subscriptions$/]);
  });

  // Fails if a Transport line described "Rent payment" inflates the Housing slice.
  test('a Transport line described "Rent payment" does not inflate the Housing slice', async () => {
    const s = posted('pc-rent-description-in-transport');
    await expenses.addExpense(s.posted);

    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill(s.search);

    const expected = s.byFilter.Housing!;
    await expect(expenses.rows).toHaveCount(expected.rows);
    await expect(expenses.total).toHaveText(`Total: ${usd(expected.total)}`);
  });

  // Fails if the Housing search leaks into a Food line whose description is "Housing"
  // when it is filtered to Transport (neither Transport row contains "housing").
  test('a Food line described "Housing" is not shown under the Transport filter', async () => {
    const s = posted('pc-description-is-other-category-name');
    await expenses.addExpense(s.posted);

    await expenses.categoryFilter.selectOption('Transport');
    await expenses.searchInput.fill(s.search);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if a category-only match ("entertain") also hits rows of an unrelated category.
  test('a category-only search term finds nothing under an unrelated category filter', async () => {
    const s = seedSearch('ss-category-only');

    await expenses.categoryFilter.selectOption('Utilities');
    await expenses.searchInput.fill(s.search);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if a partial description word ("gas") matches rows outside Transport.
  test('a partial description word does not match rows of other categories', async () => {
    const s = seedSearch('ss-partial-desc-transport');

    await expenses.searchInput.fill(s.search);

    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.categoryCells).toHaveText([/Transport$/, /Transport$/]);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });
});
