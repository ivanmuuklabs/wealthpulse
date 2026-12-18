import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { SEARCH_SCENARIOS } from './data/expensesSearchSortScenarios';

/**
 * Negative paths complementing the happy-path spec of PR #152.
 * Basis: search is a plain substring match over description | category | date
 * (see header of tests/data/expensesSearchSortScenarios.ts), applied on top of
 * the selected month + category filter. Not duplicated from
 * expenses.search.negative.spec.ts / expenses.negative.scenarios.spec.ts.
 * NOT executed when written: verify on first run.
 */
test.describe('Expenses — search negative scenarios (PR #152)', () => {
  let expenses: ExpensesPage;

  const search = (id: string) => SEARCH_SCENARIOS.find((s) => s.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if search starts matching the amount column (seeded rent is $1,200.00).
  test('searching a seeded amount value ("1200") finds nothing', async () => {
    await expenses.searchInput.fill('1200');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if search becomes fuzzy/prefix-based: a query longer than the description must not match it.
  test('a query that extends beyond an added description does not match it', async () => {
    const s = search('srch-added-line-then-search');
    await expenses.addExpense(s.seed![0]);
    await expect(expenses.rowByDescription('Zeta Consulting')).toHaveCount(1);

    await expenses.searchInput.fill('zeta consulting extra');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if a line dated outside Jan-Mar 2026 leaks into the ledger through search.
  test('a line dated outside the Jan-Mar range is not found by search', async () => {
    await expenses.addExpense({ description: 'Orphan April line', amount: '12', date: '2026-04-15' });

    await expenses.searchInput.fill('orphan');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if the category filter is ignored when the search term matches a line of another category.
  test('Housing filter + search "netflix" returns no rows', async () => {
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill('netflix');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if an added Food line shows under the Health filter when searched by its own description.
  test('an added Food line is not found under the Health filter', async () => {
    await expenses.addExpense({ description: 'Zeta Consulting', amount: '77.77', category: 'Food' });
    await expect(expenses.rowByDescription('Zeta Consulting')).toHaveCount(1);

    await expenses.categoryFilter.selectOption('Health');
    await expenses.searchInput.fill('zeta');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });
});
