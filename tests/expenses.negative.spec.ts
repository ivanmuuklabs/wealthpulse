import { test, expect } from '@playwright/test';
import { PageFactory } from './pages/PageFactory';

// Seeded data is random (Math.random in generateTransactions), so these tests
// assert relative behavior (empty state, unchanged count) rather than fixed totals.
test.beforeEach(async ({ page }) => {
  const factory = new PageFactory(page);

  const loginPage = factory.login();
  await loginPage.goto();
  await loginPage.loginAsDemo();

  await factory.expenses().navigate();
});

// Negative Test 1 — A search term matching nothing shows the empty state
// Fails if: the empty-state row, "0 transactions" footer or $0.00 total regress.
test('search with no matching term shows the empty state and zero total', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();

  await expenses.search('zzzz-no-match');

  await expect(expenses.emptyState).toBeVisible();
  await expect(expenses.transactionCount).toHaveText('0 transactions');
  await expect(expenses.totalLabel).toContainText('$0.00');
});

// Negative Test 2 — Whitespace-only search is NOT ignored (no trim in ExpensesTab)
// Source: `if (search)` is truthy for "   " and the term is not trimmed, so no row matches.
// Fails if: whitespace-only input starts being ignored/trimmed (behavior change to confirm).
test('whitespace-only search term filters out every transaction', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();

  await expenses.search('   ');

  await expect(expenses.emptyState).toBeVisible();
  await expect(expenses.transactionCount).toHaveText('0 transactions');
});

// Negative Test 3 — A date from another month is not found in the March view
// Fails if: the month filter stops being applied before the search term.
test('searching a February date in the March view finds nothing', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();

  await expenses.search('2026-02');

  await expect(expenses.emptyState).toBeVisible();
  await expect(expenses.transactionCount).toHaveText('0 transactions');
});

// Negative Test 4 — Saving without a description is rejected
// Fails if: handleAdd stops guarding on an empty description and adds a row.
test('adding an expense without a description is rejected', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();
  const countBefore = await expenses.transactionCount.innerText();

  await expenses.openForm();
  await expenses.submitExpense('', '25.00');

  // Form stays open and the list is unchanged
  await expect(expenses.descriptionInput).toBeVisible();
  await expect(expenses.transactionCount).toHaveText(countBefore);
});

// Negative Test 5 — Saving without an amount is rejected
// Fails if: handleAdd stops guarding on an empty amount and adds a row.
test('adding an expense without an amount is rejected', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();
  const countBefore = await expenses.transactionCount.innerText();

  await expenses.openForm();
  await expenses.submitExpense('Missing amount probe', '');

  await expect(expenses.descriptionInput).toBeVisible();
  await expect(expenses.transactionCount).toHaveText(countBefore);
  await expect(expenses.descriptionInput).toHaveValue('Missing amount probe');
});
