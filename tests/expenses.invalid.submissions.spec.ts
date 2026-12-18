import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { INVALID_SUBMISSION_CASES } from './data/expenses.critical.scenarios.pr176';

/**
 * Negative tests driven by INVALID_SUBMISSION_CASES (PR #223 dataset).
 * Each invalid submission must not create a ledger line: the March row count and
 * total stay at the seed baseline. The dataset marks app validation as unconfirmed
 * (verified: false), so a failure here may reveal a real validation gap.
 */
test.describe('Expenses — invalid submissions create no ledger line', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  for (const c of INVALID_SUBMISSION_CASES) {
    test(`${c.title} is not posted`, async () => {
      await expenses.addExpense({ description: c.description, amount: c.amount });

      // Regression caught: an invalid entry being added to the ledger or total.
      await expect(expenses.rows).toHaveCount(c.expectedCount);
      await expect(expenses.total).toHaveText(`Total: ${usd(c.expectedTotal)}`);
      await expect(expenses.transactionCount).toHaveText(`${c.expectedCount} transactions`);
    });
  }
});
