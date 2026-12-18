import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  MONTH_EDGE_POSTING_CASES,
  FRESH_SEARCH_CASES,
} from './data/expenses.critical.scenarios.extra';

/**
 * Additional negative tests complementing tests/expenses.negative.extra.spec.ts (PR #176).
 * Each checks something that must NOT appear, match or change.
 * Not executed; statically reviewed only.
 */
test.describe('Expenses — negative scenarios (PR #176 follow-up)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a posting on the 2nd of February does not leak into Jan or Mar', async () => {
    const c = MONTH_EDGE_POSTING_CASES[2]; // 2026-02-02
    await expenses.selectMonth(c.visibleIn);
    await expenses.addExpense({ description: c.description, amount: c.amount, date: c.date });

    // Fails if the posting is filed under another period
    for (const month of c.untouched) {
      await expenses.selectMonth(month);
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  });

  test('a posting on the 30th of March does not leak into Jan or Feb', async () => {
    const c = MONTH_EDGE_POSTING_CASES[5]; // 2026-03-30
    await expenses.selectMonth(c.visibleIn);
    await expenses.addExpense({ description: c.description, amount: c.amount, date: c.date });

    for (const month of c.untouched) {
      await expenses.selectMonth(month);
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  });

  test('an unrelated search term does not match a freshly posted line', async () => {
    const c = FRESH_SEARCH_CASES[0]; // 'Quarterly accounting fee'
    await expenses.addExpense({ description: c.description, amount: c.amount });
    await expect(expenses.rowByDescription(c.description)).toHaveCount(1);

    // 'premium' belongs to a different dataset line and appears in no seeded row
    await expenses.searchInput.fill(FRESH_SEARCH_CASES[1].term);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  test('a January date fragment matches nothing in March', async () => {
    // Seed lines are dated the 1st of their own month (2026-03-01 in March)
    await expenses.selectMonth('Mar');
    await expenses.searchInput.fill('2026-01');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a Food posting in February leaves the January Food subtotal unchanged', async () => {
    await expenses.selectMonth('Feb');
    await expenses.addExpense({
      description: 'Feb-only food posting',
      amount: '47.30',
      category: 'Food',
      date: '2026-02-18',
    });

    await expenses.selectMonth('Jan');
    await expenses.categoryFilter.selectOption('Food');
    await expect(expenses.rowByDescription('Feb-only food posting')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
  });
});
