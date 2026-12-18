import { test, expect } from '@playwright/test';
import { PageFactory } from './pages/PageFactory';

// Negative tests for the Expenses tab (search, category filter, add-expense validation).
// The seed data is random (Math.random in generateTransactions), so every assertion
// below is independent of specific seeded rows.
test.beforeEach(async ({ page }) => {
  const factory = new PageFactory(page);
  await factory.login().goto();
  await factory.login().loginAsDemo();

  const expenses = factory.expenses();
  await expenses.navigate();
  await expect(expenses.heading).toBeVisible();
});

// Negative 1 — a term matching nothing shows the empty state and zero totals.
// Fails if the empty-state row, the "0 transactions" label or the $0.00 total regress.
test('search with a term that matches nothing shows the empty state and zero totals', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();

  await expenses.search('zzzz-no-match');

  await expect(expenses.emptyState).toBeVisible();
  await expect(expenses.countLabel).toHaveText('0 transactions');
  await expect(expenses.totalLabel).toContainText('$0.00');
});

// Negative 2 — a date from another month is not found in the March view
// (month filter applies before search). Fails if search leaks other months' rows.
test('searching a February date in the March view finds no transactions', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();

  await expenses.search('2026-02');

  await expect(expenses.emptyState).toBeVisible();
  await expect(expenses.countLabel).toHaveText('0 transactions');
});

// Negative 3 — category filter and search are combined (AND): no Housing line can
// have a "Netflix" description (Netflix is a Subscriptions description).
// Fails if the search ignores the active category filter.
test('Housing filter combined with a Subscriptions-only search term shows no results', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();

  await expenses.filterByCategory('Housing');
  await expect(expenses.countLabel).toHaveText('1 transaction');

  await expenses.search('Netflix');

  await expect(expenses.emptyState).toBeVisible();
  await expect(expenses.countLabel).toHaveText('0 transactions');
});

// Negative 4 — Save with an empty description is rejected (handleAdd returns early).
// Fails if a line without a description gets added.
test('saving an expense without a description does not add a transaction', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();
  const rowsBefore = await expenses.rows.count();

  await expenses.openForm();
  await expenses.amountInput.fill('25.00');
  await expenses.saveButton.click();

  // Form stays open (it is only closed after a successful add) and the table is unchanged
  await expect(expenses.descriptionInput).toBeVisible();
  await expect(expenses.rows).toHaveCount(rowsBefore);
});

// Negative 5 — Save with an empty amount is rejected.
// Fails if a line without an amount gets added (it would render as NaN).
test('saving an expense without an amount does not add a transaction', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();
  const rowsBefore = await expenses.rows.count();

  await expenses.openForm();
  await expenses.descriptionInput.fill('Negative test no amount');
  await expenses.saveButton.click();

  await expect(expenses.descriptionInput).toBeVisible();
  await expect(expenses.rows).toHaveCount(rowsBefore);
  await expect(page.getByText('Negative test no amount', { exact: true })).toHaveCount(0); // input values are not text nodes, so any match would be a table row
});
