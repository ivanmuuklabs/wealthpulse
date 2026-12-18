import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, budgetCard, SEED } from './helpers/expensesSetup';

/**
 * Negative counterparts to tests/expenses.followup.happy.spec.ts (PR #136).
 * They exercise the same flows (posting under a category filter, period-scoped
 * search, Budgets card spend) with inputs that must NOT change the outcome.
 * Expectations rely only on seed figures and on mechanisms already asserted by
 * existing specs. Not executed when written.
 */
test.describe('Expenses — follow-up negative scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a rejected posting (no amount) under an active category filter changes nothing', async () => {
    await expenses.categoryFilter.selectOption('Food');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);

    await expenses.openForm();
    await expenses.descriptionInput.fill('Filtered no-amount probe');
    await expenses.saveButton.click();

    // Fails if a submission without an amount is posted or the filtered view is altered
    await expect(expenses.descriptionInput).toBeVisible(); // form stays open
    await expect(expenses.rowByDescription('Filtered no-amount probe')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Food.total)}`);
  });

  test('a rejected posting (no description) leaves the ledger and total unchanged', async () => {
    await expenses.openForm();
    await expenses.amountInput.fill('25'); // description left empty
    await expenses.saveButton.click();

    // Fails if an expense without a description is accepted
    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a line posted in Feb is not found by searching its description in Jan', async () => {
    await expenses.selectMonth('Feb');
    await expenses.addExpense({ description: 'Feb-only vendor', amount: '12', date: '2026-02-10' });
    await expect(expenses.rowByDescription('Feb-only vendor')).toHaveCount(1);

    await expenses.selectMonth('Jan');
    await expenses.searchInput.fill('Feb-only vendor');
    // Fails if search leaks results from another period
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a line posted in Feb does not alter the Jan row count or total', async () => {
    await expenses.selectMonth('Feb');
    await expenses.addExpense({ description: 'Feb-only total probe', amount: '99', date: '2026-02-12' });
    await expect(expenses.rowByDescription('Feb-only total probe')).toHaveCount(1);

    await expenses.selectMonth('Jan');
    // Fails if a posting is counted in a period other than its own
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.rowByDescription('Feb-only total probe')).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a rejected posting does not change the Budgets card spend', async ({ page }) => {
    await goToTab(page, 'Budgets');
    const card = budgetCard(page, 'Food');
    const before = (await card.textContent()) ?? '';
    expect(before).not.toBe('');

    await goToTab(page, 'Expenses');
    await expenses.openForm();
    await expenses.descriptionInput.fill('Budget no-amount probe');
    await expenses.formCategorySelect.selectOption('Food'); // amount left empty
    await expenses.saveButton.click();
    await expect(expenses.descriptionInput).toBeVisible();

    await goToTab(page, 'Budgets');
    // Fails if a rejected submission leaks into the category spend
    await expect(budgetCard(page, 'Food')).toHaveText(before);
  });
});
