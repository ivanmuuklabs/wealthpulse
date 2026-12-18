import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, kpiValue, budgetCard, SEED } from './helpers/expensesSetup';
import {
  ACTIVE_VIEW_POSTING_SCENARIOS,
  BUDGET_TONE_SCENARIOS,
  MONTH_OVER_MONTH_SCENARIOS,
} from './data/expensesViewBudgetDashboardScenarios';

/**
 * Negative tests built on the datasets added in PR #178: situations where a
 * posting must NOT show up / must NOT be flagged. Expected values come from the
 * datasets (derived from reading src/App.jsx); not executed when written.
 */
const pick = <T extends { id: string }>(list: T[], id: string): T => {
  const s = list.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — negative scenarios (active view, budgets, months)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a Housing posting is not listed under the Food filter and leaves the filtered total unchanged', async () => {
    const s = pick(ACTIVE_VIEW_POSTING_SCENARIOS, 'av-food-filter-post-housing');
    await expenses.categoryFilter.selectOption('Food');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);

    await expenses.addExpense(s.posting);

    await expect(expenses.rowByDescription(s.posting.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);

    // The line was booked: clearing the filter shows it (16 lines / $1,882.00)
    await expenses.categoryFilter.selectOption('All');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + 1);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth + 500)}`);
  });

  test('a posting that does not match an active search keeps the empty state and a $0.00 total', async () => {
    const s = pick(ACTIVE_VIEW_POSTING_SCENARIOS, 'av-search-no-hit-post-nonmatch');
    await expenses.searchInput.fill(s.view.search);
    await expect(expenses.emptyState).toBeVisible();

    await expenses.addExpense(s.posting);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.rowByDescription(s.posting.description)).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  test('spend landing exactly on the budget (100%) is not labelled as over budget', async ({ page }) => {
    const s = pick(BUDGET_TONE_SCENARIOS, 'tone-100-exact');
    await expenses.addExpense(s.posting);
    await goToTab(page, 'Budgets');

    const card = budgetCard(page, s.category).last();
    await expect(card).toContainText(s.expectedRemainingText); // "$0.00 left"
    await expect(card).toContainText(s.expectedPercentText);
    await expect(card).not.toContainText('over');
  });

  test('one cent over budget is flagged as over although the percentage still rounds to 100%', async ({ page }) => {
    const s = pick(BUDGET_TONE_SCENARIOS, 'tone-over-one-cent');
    await expenses.addExpense(s.posting);
    await goToTab(page, 'Budgets');

    const card = budgetCard(page, s.category).last();
    await expect(card).toContainText(s.expectedRemainingText); // "$0.01 over"
    await expect(card).toContainText(s.expectedPercentText); // "100%"
    await expect(card).not.toContainText('left');
  });

  test('a February posting does not change the March ledger or the March Total Spent', async ({ page }) => {
    const s = pick(MONTH_OVER_MONTH_SCENARIOS, 'mom-feb-down');
    await expenses.addExpense(s.posting);

    // March view stays at the seeded ledger
    await expect(expenses.rowByDescription(s.posting.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotalSpent)}`);

    await goToTab(page, 'Charts');
    await expect(kpiValue(page, 'Total Spent')).toHaveText(usd(s.expectedTotalSpent));
    await expect(kpiValue(page, 'Net Savings')).toHaveText(usd(s.expectedNetSavings));
  });
});
