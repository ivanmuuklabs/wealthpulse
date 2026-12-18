import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  CATEGORY_ACCUMULATION_CASES,
  ROUNDING_BATCHES,
  CROSS_MONTH_DUPLICATE_CASES,
  POSTED_FILTER_CASES,
  PADDED_DESCRIPTION_CASES,
} from './data/expenses.critical.accumulation-and-isolation';

/**
 * Negative counterparts of the datasets added in PR #145: the same inputs, but
 * submitted without an Amount (rejected; the form stays open, as observed in
 * expenses.negative.spec.ts) or searched without having been posted.
 * Not executed yet: expectations derive from SEED and from the dataset values.
 */
test.describe('Expenses — negative scenarios for accumulation and isolation datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('rejected repeated postings in one category do not accumulate in its subtotal', async () => {
    await expenses.openForm();
    for (const c of CATEGORY_ACCUMULATION_CASES) {
      await expenses.formCategorySelect.selectOption(c.category);
      for (const p of c.postings) {
        await expenses.descriptionInput.fill(p.description); // amount left empty
        await expenses.amountInput.fill('');
        await expenses.saveButton.click();
        await expect(expenses.descriptionInput).toBeVisible(); // form stays open
      }
    }
    for (const c of CATEGORY_ACCUMULATION_CASES) {
      await expenses.categoryFilter.selectOption(c.category);
      await expect(expenses.rows).toHaveCount(SEED.byCategory[c.category].count);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory[c.category].total)}`);
      await expect(expenses.rowByDescription(c.postings[0].description)).toHaveCount(0);
    }
  });

  test('rejected small-amount batches never move the ledger total toward the rounded sum', async () => {
    await expenses.openForm();
    for (const b of ROUNDING_BATCHES) {
      await expenses.formCategorySelect.selectOption(b.category);
      for (let i = 0; i < b.amounts.length; i++) {
        await expenses.descriptionInput.fill(`Rejected rounding ${i + 1}`);
        await expenses.amountInput.fill('');
        await expenses.saveButton.click();
        await expect(expenses.descriptionInput).toBeVisible();
      }
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
      await expect(expenses.total).not.toHaveText(`Total: ${usd(b.expectedLedgerTotal)}`);
    }
  });

  test('a duplicate line rejected in two months leaves Jan, Feb and Mar at the seed baseline', async () => {
    await expenses.openForm();
    for (const c of CROSS_MONTH_DUPLICATE_CASES) {
      await expenses.formCategorySelect.selectOption(c.category);
      for (const p of c.postings) {
        await expenses.dateInput.fill(p.date);
        await expenses.descriptionInput.fill(c.description); // amount left empty
        await expenses.amountInput.fill('');
        await expenses.saveButton.click();
        await expect(expenses.descriptionInput).toBeVisible();
      }
      for (const month of ['Jan', 'Feb', 'Mar'] as const) {
        await expenses.selectMonth(month);
        await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
        await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
        await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
      }
    }
  });

  test('a posted line is hidden when a different category filter is active', async () => {
    const c = POSTED_FILTER_CASES.find((x) => x.expectedRows === 0 && x.category !== x.filterCategory);
    expect(c).toBeDefined();
    await expenses.addExpense({ description: c!.description, amount: c!.amount, category: c!.category });
    await expect(expenses.saveButton).toBeHidden(); // accepted

    await expenses.categoryFilter.selectOption(c!.filterCategory);
    await expenses.searchInput.fill(c!.term);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(c!.expectedTotal)}`);
  });

  test('padded descriptions rejected for a missing amount are not findable by search', async () => {
    await expenses.openForm();
    for (const c of PADDED_DESCRIPTION_CASES) {
      await expenses.descriptionInput.fill(c.description); // amount left empty
      await expenses.amountInput.fill('');
      await expenses.saveButton.click();
      await expect(expenses.descriptionInput).toBeVisible();
    }
    for (const c of PADDED_DESCRIPTION_CASES) {
      await expenses.searchInput.fill(c.description.trim());
      await expect(expenses.emptyState).toBeVisible();
      await expect(expenses.transactionCount).toHaveText('0 transactions');
    }
    await expenses.searchInput.fill('');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
