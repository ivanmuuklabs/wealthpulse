import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, budgetCard, SEED } from './helpers/expensesSetup';
import {
  BUDGET_BOUNDARY_CASES,
  FILTERED_POSTING_CASES,
  CROSS_PERIOD_SEARCH_CASES,
} from './data/expenses.followup.scenarios';

/**
 * Happy paths for the follow-up datasets (PR #108). Only the flows whose mechanism
 * is already asserted by existing specs are covered; the datasets are `verified: false`,
 * so wording at exactly 100% budget, rounding and whitespace handling are NOT asserted here.
 */
test.describe('Expenses — follow-up happy paths', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test.describe('budget boundary', () => {
    for (const c of BUDGET_BOUNDARY_CASES) {
      test(`Budgets card shows the spend when a posting ${c.title}`, async ({ page }) => {
        await expenses.addExpense({ description: c.description, amount: c.amount, category: c.category });
        await expect(expenses.rowByDescription(c.description)).toHaveCount(1);

        await goToTab(page, 'Budgets');
        // Fails if the posted amount is not added to the category spend to the cent
        await expect(budgetCard(page, c.category)).toContainText(c.expectedSpendText);
      });
    }
  });

  test.describe('posting while a category filter is active', () => {
    for (const c of FILTERED_POSTING_CASES) {
      test(c.title, async () => {
        await expenses.categoryFilter.selectOption(c.activeFilter);
        await expect(expenses.rows).toHaveCount(SEED.byCategory[c.activeFilter].count);

        await expenses.addExpense({
          description: c.posting.description,
          amount: c.posting.amount,
          category: c.posting.category,
        });

        // Fails if the filtered rows or footer total do not reflect the new posting correctly
        await expect(expenses.rows).toHaveCount(c.expectedRows);
        await expect(expenses.rowByDescription(c.posting.description)).toHaveCount(c.visibleUnderFilter ? 1 : 0);
        await expect(expenses.total).toHaveText(`Total: ${usd(c.expectedTotal)}`);
      });
    }
  });

  test.describe('period-scoped search', () => {
    for (const c of CROSS_PERIOD_SEARCH_CASES) {
      test(c.title, async () => {
        // Post one line per period, selecting the month first so the date belongs to it
        for (const p of c.postings) {
          await expenses.selectMonth(p.month);
          await expenses.addExpense({ description: c.description, amount: c.amount, date: p.date });
          await expect(expenses.rowByDescription(c.description)).toHaveCount(1);
        }

        await expenses.selectMonth(c.searchIn);
        await expenses.searchInput.fill(c.description);
        // Fails if search leaks results from another month
        await expect(expenses.rows).toHaveCount(c.expectedRows);
        await expect(expenses.dateCells.first()).toHaveText(/^2026-01-/);
      });
    }
  });
});
