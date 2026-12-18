import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, budgetCard, SEED } from './helpers/expensesSetup';
import {
  BUDGET_BOUNDARY_CASES,
  FILTERED_POSTING_CASES,
  CROSS_PERIOD_SEARCH_CASES,
  SORT_AFTER_POSTING_CASES,
  NUMERIC_DISPLAY_CASES,
} from './data/expenses.followup.scenarios';

/**
 * Additional negative tests for the PR #150 follow-up spec. They consume the
 * datasets that tests/expenses.followup.negative.spec.ts does not use
 * (the other FILTERED_POSTING / BUDGET_BOUNDARY cases, SORT_AFTER_POSTING and
 * NUMERIC_DISPLAY). Datasets are `verified: false`: confirm on first run.
 */
test.describe('Expenses — extra follow-up negative scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a posting made under the Health filter does not appear under the Food filter', async () => {
    const c = FILTERED_POSTING_CASES[1];
    await expenses.categoryFilter.selectOption(c.activeFilter);
    await expenses.addExpense({ ...c.posting });
    await expect(expenses.rowByDescription(c.posting.description)).toHaveCount(1);

    await expenses.categoryFilter.selectOption('Food');

    // Fails if a Health posting leaks into another category's view
    await expect(expenses.rowByDescription(c.posting.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
  });

  test('searching in January does not return the same description booked in March', async () => {
    const c = CROSS_PERIOD_SEARCH_CASES[0];
    // Book the March line first (March is the default period), then the January one
    await expenses.addExpense({ description: c.description, amount: c.amount, date: c.postings[1].date });
    await expenses.selectMonth('Jan');
    await expenses.addExpense({ description: c.description, amount: c.amount, date: c.postings[0].date });

    await expenses.searchInput.fill(c.description);

    // Fails if the March posting is returned by a January search
    await expect(expenses.rows).toHaveCount(c.expectedRows);
    await expect(expenses.dateCells).toHaveText([c.postings[0].date]);
    await expect(expenses.dateCells).not.toContainText([c.postings[1].date]);
  });

  test('one cent over the budget is not shown as exactly spent', async ({ page }) => {
    const c = BUDGET_BOUNDARY_CASES[2];
    await expenses.addExpense({ description: c.description, amount: c.amount, category: c.category });

    await goToTab(page, 'Budgets');

    // Fails if rounding collapses $200.01 into the on-budget figure
    const card = budgetCard(page, c.category);
    await expect(card).toContainText(c.expectedSpendText);
    await expect(card).not.toContainText('$200.00 of $200.00');
  });

  test('landing exactly on the budget is not flagged as over budget', async ({ page }) => {
    const c = BUDGET_BOUNDARY_CASES[0];
    await expenses.addExpense({ description: c.description, amount: c.amount, category: c.category });

    await goToTab(page, 'Budgets');

    // Fails if a 100% spend is treated as exceeding the budget
    const card = budgetCard(page, c.category);
    await expect(card).toContainText(c.expectedSpendText);
    await expect(card).not.toContainText(/\$[\d,.]+ over/);
  });

  test('a new largest amount does not leave the old largest expense on top of the Amount sort', async () => {
    const c = SORT_AFTER_POSTING_CASES[0];
    await expenses.addExpense({ ...c.posting });
    for (let i = 0; i < c.clicks; i++) await expenses.sortBy(c.column as 'Amount');

    // Fails if the posting is not re-ordered and the seeded $1,200.00 rent stays first
    await expect(expenses.amountCells.first()).toHaveText(c.expectedFirstCell);
    await expect(expenses.amountCells.first()).not.toHaveText('-$1,200.00');
  });
});
