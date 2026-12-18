import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  REJECTED_SUBMISSION_CASES,
  CROSS_PERIOD_SEARCH_CASES,
  NON_MATCHING_SEARCH_CASES,
} from './data/expenses.critical.negative';

/**
 * Negative tests driven by tests/data/expenses.critical.negative.ts (PR #131).
 * Dataset expectations are `verified: false`: confirm on first execution.
 */
const rejected = (title: string) => REJECTED_SUBMISSION_CASES.find((c) => c.title === title)!;
const crossPeriod = (title: string) => CROSS_PERIOD_SEARCH_CASES.find((c) => c.title === title)!;
const nonMatching = (title: string) => NON_MATCHING_SEARCH_CASES.find((c) => c.title === title)!;

test.describe('Expenses — critical datasets (negative)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  /** Submits a rejected case and checks every listed month stays at the seed baseline. */
  async function expectRejected(c: (typeof REJECTED_SUBMISSION_CASES)[number]) {
    await expenses.addExpense({ description: c.description, amount: c.amount, date: c.date });

    // Rejected: form stays open
    await expect(expenses.descriptionInput).toBeVisible();
    for (const month of c.untouched) {
      await expenses.selectMonth(month);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  }

  test('a submission with an empty amount and a February date is rejected in every month', async () => {
    // Fails if a line is posted despite the missing amount
    await expectRejected(rejected('empty amount, February date'));
  });

  test('a submission with an empty description and a March date is rejected in every month', async () => {
    // Fails if a line is posted despite the missing description
    await expectRejected(rejected('empty description, March date'));
  });

  test('a January line is not found when searching from February', async () => {
    const c = crossPeriod('January line searched from February');
    await expenses.addExpense({ description: c.description, amount: c.amount, date: c.postedDate });

    await expenses.selectMonth(c.searchIn);
    await expenses.searchInput.fill(c.term);
    // Fails if search runs over all periods instead of the selected one
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(c.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(c.expectedTotal)}`);
  });

  test('a search term with extra leading characters does not match a posted line', async () => {
    const c = nonMatching('extra leading characters');
    await expenses.addExpense({ description: c.description, amount: c.amount });

    await expenses.searchInput.fill(c.term);
    // Fails if search matches loosely instead of by substring
    await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a search with words in reversed order does not match a posted line', async () => {
    const c = nonMatching('words in reversed order');
    await expenses.addExpense({ description: c.description, amount: c.amount });

    await expenses.searchInput.fill(c.term);
    // Fails if search matches per word rather than the contiguous substring
    await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });
});
