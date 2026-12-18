import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  MID_MONTH_PERIOD_CASES,
  DESCRIPTION_SEARCH_CASES,
} from './data/expenses.critical.scenarios';

/**
 * Negative tests for the flows added in expenses.happy.critical.spec.ts (PR #119):
 * posted lines must NOT be found by terms that do not belong to them, nor outside
 * their period, and rejected postings must not become searchable.
 * Only `verified: true` dataset entries are used. Not executed when written.
 */
const verifiedSearch = DESCRIPTION_SEARCH_CASES.filter((d) => d.verified);
const verifiedPeriods = MID_MONTH_PERIOD_CASES.filter((p) => p.verified);

test.describe('Expenses — critical datasets (negative, companion to happy paths)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a posted line is not found by an unrelated search term', async () => {
    const posted = verifiedSearch[0];
    const other = verifiedSearch[1];
    await expenses.addExpense({ description: posted.description, amount: posted.amount });
    await expect(expenses.rowByDescription(posted.description)).toHaveCount(1);

    // The term belongs to a description that was never posted in this test
    await expenses.searchInput.fill(other.term);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.rowByDescription(posted.description)).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a search term longer than the posted description does not match it', async () => {
    const c = verifiedSearch[0];
    await expenses.addExpense({ description: c.description, amount: c.amount });
    await expect(expenses.rowByDescription(c.description)).toHaveCount(1);

    await expenses.searchInput.fill(`${c.description} extra`);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a mid-month posting is not searchable from a different month', async () => {
    const c = verifiedPeriods[0]; // mid January, visible only in Jan
    await expenses.addExpense({ description: c.description, amount: c.amount, date: c.date });
    await expenses.selectMonth(c.visibleIn);
    await expect(expenses.rowByDescription(c.description)).toHaveCount(1);

    await expenses.selectMonth('Mar');
    await expenses.searchInput.fill(c.description);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a posting rejected for a missing amount cannot be found by search', async () => {
    const c = verifiedSearch[0];
    await expenses.openForm();
    await expenses.descriptionInput.fill(c.description); // amount left empty
    await expenses.saveButton.click();
    await expect(expenses.descriptionInput).toBeVisible(); // form stays open

    await expenses.searchInput.fill(c.term);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
  });

  test('searching one posted line excludes the other posted lines', async () => {
    const [first, second] = verifiedSearch;
    await expenses.addExpense({ description: first.description, amount: first.amount });
    await expenses.addExpense({ description: second.description, amount: second.amount });
    await expect(expenses.rowByDescription(first.description)).toHaveCount(1);
    await expect(expenses.rowByDescription(second.description)).toHaveCount(1);

    await expenses.searchInput.fill(second.term);

    await expect(expenses.rowByDescription(second.description)).toHaveCount(1);
    await expect(expenses.rowByDescription(first.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(second.expectedRows);
  });
});
