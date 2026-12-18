import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Negative paths derived from the scenarios in
 * tests/data/expensesFilterSearchPeriodScenarios.ts (PR #203):
 * date-fragment search scoped by period, literal search text, and an added
 * expense hidden by a non-matching category. Assumes seeded dates are the 1st
 * of each month and that search matches a date fragment (see
 * expenses.search.filter.spec.ts). Not executed when written.
 */
test.describe('Expenses — filter + search + period negative scenarios (seeded ledger)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a February date fragment in the March view shows the empty state', async () => {
    await expenses.selectMonth('Mar');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);

    await expenses.searchInput.fill('2026-02');

    // Period wins: March view cannot show February-dated lines
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('switching the period after a date-fragment search empties the result', async () => {
    await expenses.selectMonth('Jan');
    await expenses.searchInput.fill('2026-01');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);

    await expenses.selectMonth('Feb');

    // The January fragment must not keep January rows in the February view
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  test('Utilities filter with a different month fragment shows a zero total', async () => {
    await expenses.selectMonth('Mar');
    await expenses.categoryFilter.selectOption('Utilities');
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Utilities.total)}`);

    await expenses.searchInput.fill('2026-01');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('markup in the search box is matched as text and returns no rows', async () => {
    await expenses.searchInput.fill('<script>alert(1)</script>');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    // Search box keeps the literal text; the page is still usable after clearing
    await expect(expenses.searchInput).toHaveValue('<script>alert(1)</script>');
    await expenses.searchInput.fill('');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('an added February Food expense is hidden by a Housing filter in February', async () => {
    await expenses.selectMonth('Feb');
    await expenses.addExpense({
      description: 'Feb lunch',
      amount: '12.00',
      category: 'Food',
      date: '2026-02-20',
    });
    await expenses.searchInput.fill('lunch');
    await expect(expenses.rowByDescription('Feb lunch')).toHaveCount(1);

    await expenses.categoryFilter.selectOption('Housing');

    // Same search and period, wrong category: the new line must not show
    await expect(expenses.rowByDescription('Feb lunch')).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });
});
