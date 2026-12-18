import { test, expect } from '@playwright/test';
import { ExpensesPage, CATEGORIES, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Controller view: slicing the ledger (by text or by account) must always return
 * the right lines AND a footer total that reconciles to what is on screen.
 */
test.describe('Expenses — search and category analysis', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test.describe('search', () => {
    test('searching a description returns that line and a singular count', async () => {
      await expenses.searchInput.fill('Rent');
      await expect(expenses.rows).toHaveCount(1);
      await expect(expenses.transactionCount).toHaveText('1 transaction');
      await expect(expenses.total).toHaveText(`Total: ${usd(1200)}`);
    });

    test('search is case-insensitive and totals the matching lines', async () => {
      await expenses.searchInput.fill('NETFLIX');
      await expect(expenses.rows).toHaveCount(2);
      await expect(expenses.total).toHaveText(`Total: ${usd(16)}`);
    });

    test('search also matches the category name', async () => {
      await expenses.searchInput.fill('health');
      await expect(expenses.rows).toHaveCount(2);
      await expect(expenses.categoryCells).toHaveText([/Health$/, /Health$/]);
      await expect(expenses.total).toHaveText(`Total: ${usd(30)}`);
    });

    test('search also matches a date fragment', async () => {
      await expenses.addExpense({ description: 'Late invoice', amount: '5', date: '2026-03-28' });
      await expenses.searchInput.fill('03-28');
      await expect(expenses.rows).toHaveCount(1);
      await expect(expenses.rowByDescription('Late invoice')).toHaveCount(1);
    });

    test('a search with no hits shows the empty state and a zero total', async () => {
      await expenses.searchInput.fill('zzz-no-such-vendor');
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.transactionCount).toHaveText('0 transactions');
      await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    });

    test('search and category filter combine (AND)', async () => {
      await expenses.categoryFilter.selectOption('Food');
      await expenses.searchInput.fill('whole');
      await expect(expenses.rows).toHaveCount(2);

      // "Rent" exists, but not in Food, so the intersection is empty
      await expenses.searchInput.fill('rent');
      await expect(expenses.emptyState).toBeVisible();
    });

    test('clearing the search restores the full ledger', async () => {
      await expenses.searchInput.fill('Rent');
      await expect(expenses.rows).toHaveCount(1);
      await expenses.searchInput.fill('');
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    });

    test('search is scoped to the selected period', async () => {
      await expenses.selectMonth('Feb');
      await expenses.searchInput.fill('Rent');
      await expect(expenses.rows).toHaveCount(1);
      await expect(expenses.dateCells.first()).toHaveText(/^2026-02-/);
    });
  });

  test.describe('category analysis', () => {
    test('Housing filter isolates the single rent line', async () => {
      await expenses.categoryFilter.selectOption('Housing');
      await expect(expenses.rows).toHaveCount(1);
      await expect(expenses.total).toHaveText(`Total: ${usd(1200)}`);
    });

    test('Utilities filter returns two lines totalling $60.00', async () => {
      await expenses.categoryFilter.selectOption('Utilities');
      await expect(expenses.rows).toHaveCount(2);
      await expect(expenses.total).toHaveText(`Total: ${usd(60)}`);
    });

    test('per-category subtotals add back to the ledger total', async () => {
      let sum = 0;
      for (const category of CATEGORIES) {
        const expected = SEED.byCategory[category];
        await expenses.categoryFilter.selectOption(category);
        await expect(expenses.rows).toHaveCount(expected.count);
        await expect(expenses.total).toHaveText(`Total: ${usd(expected.total)}`);
        sum += expected.total;
      }
      expect(sum).toBe(SEED.totalPerMonth);
    });

    test('returning the filter to All Categories restores the full ledger', async () => {
      await expenses.categoryFilter.selectOption('Housing');
      await expect(expenses.rows).toHaveCount(1);
      await expenses.categoryFilter.selectOption('All');
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    });

    test('the category filter stays applied when the period changes', async () => {
      await expenses.categoryFilter.selectOption('Housing');
      await expenses.selectMonth('Feb');
      await expect(expenses.rows).toHaveCount(1);
      await expect(expenses.dateCells.first()).toHaveText(/^2026-02-/);
    });
  });
});
