import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  BLANK_DESCRIPTION_CASES,
  CATEGORY_MONTH_CASES,
  COMBINED_FILTER_CASES,
} from './data/expenses.critical.invalid-and-combined';

/**
 * Negative tests for the datasets added in PR #124.
 * Rejection rule relied on: ExpensesTab.handleAdd returns early when the description
 * or amount string is empty (`if (!fDesc || !fAmt) return;`, see
 * expenses.add.controls.gaps.spec.ts). Whitespace/negative/zero cases are NOT used
 * here because the app is known to accept them.
 * Not executed yet: confirm on first run.
 */
test.describe('Expenses — negative scenarios for invalid-and-combined datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Regression caught: an empty description starts being posted.
  test('an empty description with a valid amount is rejected and the ledger stays at the seed', async () => {
    const empty = BLANK_DESCRIPTION_CASES.find((c) => c.title === 'empty description')!;
    await expenses.openForm();
    await expenses.descriptionInput.fill(empty.description);
    await expenses.amountInput.fill(empty.amount);
    await expenses.saveButton.click();

    await expect(expenses.descriptionInput).toBeVisible(); // form stays open
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  // Regression caught: a lone "-" is parsed and posted (e.g. as NaN) instead of being treated as empty.
  test('a lone minus sign in Amount is not accepted and nothing is posted', async () => {
    await expenses.openForm();
    await expenses.descriptionInput.fill('Minus only probe');
    // type=number: the browser keeps no value for a lone "-"; typed (not filled) to avoid a fill() error
    await expenses.amountInput.pressSequentially('-');
    await expect(expenses.amountInput).toHaveValue('');

    await expenses.saveButton.click();
    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.rowByDescription('Minus only probe')).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  // Regression caught: a rejected Jan/Feb posting leaks into any month's ledger.
  test('empty-description postings dated in Jan and Feb leave every month untouched', async () => {
    await expenses.openForm();
    for (const c of CATEGORY_MONTH_CASES) {
      await expenses.dateInput.fill(c.date);
      await expenses.descriptionInput.fill('');
      await expenses.amountInput.fill(c.amount);
      await expenses.formCategorySelect.selectOption(c.category);
      await expenses.saveButton.click();
      await expect(expenses.descriptionInput).toBeVisible();
    }
    for (const month of ['Jan', 'Feb', 'Mar'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  });

  // Regression caught: category filter and search stop being ANDed (rows from one leak into the other).
  test('category filter combined with a non-matching search shows the empty state', async () => {
    const noMatch = COMBINED_FILTER_CASES.filter((c) => c.expectedRows === 0);
    expect(noMatch.length).toBeGreaterThan(0);
    for (const c of noMatch) {
      await expenses.categoryFilter.selectOption(c.category);
      await expenses.searchInput.fill(c.term);
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.transactionCount).toHaveText('0 transactions');
      await expect(expenses.total).toHaveText(`Total: ${usd(c.expectedTotal)}`);
    }
  });

  // Regression caught: clearing a non-matching search does not restore the filtered category rows.
  test('clearing a non-matching search under a category filter restores that category only', async () => {
    const c = COMBINED_FILTER_CASES[0]; // Housing + no-match term
    await expenses.categoryFilter.selectOption(c.category);
    await expenses.searchInput.fill(c.term);
    await expect(expenses.emptyState).toBeVisible();

    await expenses.searchInput.fill('');
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Housing.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Housing.total)}`);
  });
});
