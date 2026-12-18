import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, budgetCard, SEED } from './helpers/expensesSetup';
import {
  BUDGET_BOUNDARY_CASES,
  FILTERED_POSTING_CASES,
  CROSS_PERIOD_SEARCH_CASES,
} from './data/expenses.followup.scenarios';

/**
 * Negative tests driven by the PR #108 follow-up datasets (all `verified: false`
 * there). Expectations come from SEED arithmetic and existing spec assertions;
 * confirm on first run. Each test asserts that something must NOT happen.
 */
test.describe('Expenses — follow-up negative scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a posting outside the active category filter does not appear in the filtered list', async () => {
    const c = FILTERED_POSTING_CASES[0];
    await expenses.categoryFilter.selectOption(c.activeFilter);
    await expect(expenses.rows).toHaveCount(c.expectedRows);

    await expenses.addExpense({ ...c.posting });

    // Fails if the new Food line leaks into the Housing-filtered view
    await expect(expenses.rowByDescription(c.posting.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(c.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(c.expectedTotal)}`);
  });

  test('a posting hidden by the filter is still booked and shows once the filter is cleared', async () => {
    const c = FILTERED_POSTING_CASES[0];
    await expenses.categoryFilter.selectOption(c.activeFilter);
    await expenses.addExpense({ ...c.posting });
    await expect(expenses.rowByDescription(c.posting.description)).toHaveCount(0);

    await expenses.categoryFilter.selectOption('All');

    // Fails if a hidden posting is silently dropped instead of just filtered out
    await expect(expenses.rowByDescription(c.posting.description)).toHaveCount(1);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth + 7.77)}`);
  });

  test('search finds nothing in a month that does not hold the posting', async () => {
    const c = CROSS_PERIOD_SEARCH_CASES[0];
    // Book the description in Jan only
    await expenses.selectMonth('Jan');
    await expenses.addExpense({ description: c.description, amount: c.amount, date: c.postings[0].date });
    await expenses.searchInput.fill(c.description);
    await expect(expenses.rows).toHaveCount(c.expectedRows);

    await expenses.selectMonth('Feb');

    // Fails if search leaks across periods
    await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  test('a posting dated in another month does not appear under the active category filter in March', async () => {
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.addExpense({
      description: 'Feb housing line',
      amount: '37.45',
      category: 'Housing',
      date: '2026-02-20',
    });

    // Fails if a February posting is counted in the March Housing view
    await expect(expenses.rowByDescription('Feb housing line')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Housing.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Housing.total)}`);
  });

  test('one cent under the budget is not reported as fully spent', async ({ page }) => {
    const c = BUDGET_BOUNDARY_CASES[1];
    await expenses.addExpense({ description: c.description, amount: c.amount, category: c.category });

    await goToTab(page, 'Budgets');

    // Fails if rounding turns $199.99 into a 100% hit ("$200.00 of $200.00")
    const card = budgetCard(page, c.category);
    await expect(card).toContainText(c.expectedSpendText);
    await expect(card).not.toContainText('$200.00 of $200.00');
  });
});
