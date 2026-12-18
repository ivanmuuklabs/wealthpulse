import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';

/**
 * Additional negative paths for the search / period / category filters (PR #134).
 * Complements expenses.search.sort.negative.spec.ts without repeating its cases.
 * Basis: search is a case-insensitive substring match on description | category | date,
 * applied on top of the selected month and category; handleAdd returns early on an
 * empty description or amount (see expenses.search.filter.spec.ts and
 * expenses.negative.scenarios.spec.ts). App source not re-read. Not executed: verify in CI.
 */
test.describe('Expenses — extra filter negatives', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if "*" starts acting as a glob wildcard ("ren*" would match "Rent").
  test('glob wildcard "ren*" is matched literally and finds nothing', async () => {
    await expenses.searchInput.fill('ren*');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  // Fails if search matches dates outside the selected period (seeded March lines are all 2026-03-*).
  test('searching a January date fragment while on March shows nothing', async () => {
    await expenses.selectMonth('Mar');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expenses.searchInput.fill('2026-01');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if the category filter is ignored when the search text matches another category's name.
  test('Food filter + search "health" (another category name) is empty', async () => {
    await expenses.categoryFilter.selectOption('Food');
    await expenses.searchInput.fill('health');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  // Fails if an add without an amount slips through while a search is active.
  test('empty amount is rejected while a search is active: results unchanged', async () => {
    await expenses.searchInput.fill('Rent');
    await expect(expenses.rows).toHaveCount(1);
    await expenses.addExpense({ description: 'Rent probe', amount: '' });
    await expect(expenses.amountInput).toBeVisible();
    await expect(expenses.rows).toHaveCount(1);
    await expect(expenses.rowByDescription('Rent probe')).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(1200)}`);
  });

  // Fails if the category filter is lost after a period change, letting a non-Housing line match.
  test('Housing filter kept on Feb + search "netflix" is empty', async () => {
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.selectMonth('Feb');
    await expect(expenses.rows).toHaveCount(1);
    await expenses.searchInput.fill('netflix');
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });
});
