import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  MONTH_EDGE_POSTING_CASES,
  CATEGORY_FILTER_OTHER_MONTH_CASES,
  FRESH_SEARCH_CASES,
  SEED_SEARCH_OTHER_MONTH_CASES,
} from './data/expenses.critical.scenarios.extra';

/**
 * Negative tests built on the extra critical datasets (PR #126): things that must
 * NOT show up, NOT change, or NOT match. Not executed; statically reviewed only.
 */
test.describe('Expenses — negative scenarios (extra datasets)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a date fragment of another month matches nothing in February', async () => {
    const c = SEED_SEARCH_OTHER_MONTH_CASES[1]; // '2026-03' searched in Feb
    await expenses.selectMonth(c.month);
    await expenses.searchInput.fill(c.term);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(c.expectedTotal)}`);
  });

  test('a posting on the 2nd of January does not leak into Feb or Mar', async () => {
    const c = MONTH_EDGE_POSTING_CASES[0];
    await expenses.addExpense({ description: c.description, amount: c.amount, date: c.date });

    // Fails if the posting is filed under the wrong period
    for (const month of c.untouched) {
      await expenses.selectMonth(month);
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  });

  test('a freshly posted January line is not found by searching in March', async () => {
    const c = FRESH_SEARCH_CASES[0];
    // Posted with a January date while March is the viewed period
    await expenses.addExpense({ description: c.description, amount: c.amount, date: '2026-01-20' });

    await expenses.selectMonth('Mar');
    await expenses.searchInput.fill(c.term);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
  });

  test('a Housing posting in January leaves the Food subtotal unchanged', async () => {
    const c = CATEGORY_FILTER_OTHER_MONTH_CASES[0]; // Housing in Jan
    await expenses.selectMonth(c.month);
    await expenses.addExpense({
      description: c.description,
      amount: c.amount,
      category: c.category,
      date: c.date,
    });

    await expenses.categoryFilter.selectOption('Food');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
    await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
  });

  test('a matching search term is excluded by a different category filter', async () => {
    const c = FRESH_SEARCH_CASES[2]; // 'counsel' vs 'Legal Counsel Retainer'
    await expenses.addExpense({
      description: c.description,
      amount: c.amount,
      category: 'Shopping',
    });

    await expenses.categoryFilter.selectOption('Food');
    await expenses.searchInput.fill(c.term);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });
});
