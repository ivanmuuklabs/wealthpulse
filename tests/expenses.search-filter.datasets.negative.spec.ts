import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  FILTER_RESET_SCENARIOS,
  NO_HIT_SEARCH_TERMS,
  POSTED_SEARCH_SCENARIOS,
} from './data/expensesSearchFilterScenarios';

/**
 * Negative tests for the datasets added in PR #164
 * (tests/data/expensesSearchFilterScenarios.ts). They do not repeat the cases already
 * in tests/expenses.filter-search.negative.spec.ts (Housing subtotal, 'team lunch' under
 * Housing, 'team dinner', rejected saves).
 * Not executed when written: expected values come from the datasets and SEED.
 */
const noHit = (id: string) => {
  const s = NO_HIT_SEARCH_TERMS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown no-hit term ${id}`);
  return s;
};
const posted = (id: string) => {
  const s = POSTED_SEARCH_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown posted scenario ${id}`);
  return s;
};

test.describe('Expenses — negative: search/filter datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if a nonsense term still returns rows or leaves a non-zero footer total.
  test('a nonsense search term shows the empty state and a zero total', async () => {
    await expenses.searchInput.fill(noHit('nh-nonsense').term);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if search ignores the active category filter ('Rent' exists only under Housing).
  test('searching "rent" under the Food filter does not surface the Housing rent row', async () => {
    const { term, filter } = noHit('nh-wrong-category-combo') as { term: string; filter: 'Food' };
    await expenses.categoryFilter.selectOption(filter);
    await expenses.searchInput.fill(term);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if a misspelled fragment is fuzzy-matched to the posted expense.
  test('a misspelled word does not match the posted expense', async () => {
    const s = posted('ps-exact-lower');
    await expenses.addExpense(s.posted);
    await expect(expenses.rowByDescription(s.posted.description)).toHaveCount(1);

    await expenses.searchInput.fill('team lnch');

    await expect(expenses.rowByDescription(s.posted.description)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
  });

  // Fails if the date search matches a date other than the posting's (default form date 2026-03-15).
  test('a date fragment of a different day does not match the posted expense', async () => {
    const s = posted('ps-date-fragment');
    await expenses.addExpense(s.posted);
    await expect(expenses.rowByDescription(s.posted.description)).toHaveCount(1);

    await expenses.searchInput.fill('03-16');

    await expect(expenses.rowByDescription(s.posted.description)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
  });

  // Fails if a Food posting leaks into the subtotal of any other category filter.
  test('a Food expense does not change the subtotal of any non-Food category', async () => {
    await expenses.addExpense(FILTER_RESET_SCENARIOS[0].posted);

    for (const sc of FILTER_RESET_SCENARIOS.filter((x) => x.filter !== 'Food')) {
      await expenses.categoryFilter.selectOption(sc.filter);
      await expect(expenses.rows).toHaveCount(SEED.byCategory[sc.filter].count);
      await expect(expenses.total).toHaveText(`Total: ${usd(sc.expectedFilteredTotal)}`);
    }
  });
});
