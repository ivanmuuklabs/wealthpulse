import { test, expect } from '@playwright/test';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { PADDED_SEARCH_CASES } from './data/expenses.critical.scenarios.batch4';

// Negative tests for PR #230. Baseline: openExpensesSeeded (Math.random = 0),
// March selected by default -> SEED.transactionsPerMonth rows totalling SEED.totalPerMonth.
// Not executed yet: behaviour derived from the app's handleAdd guard (`if (!fDesc || !fAmt) return`)
// and its search filter (case-insensitive `includes`, no trimming).

test.describe('Expenses - negative scenarios (batch4)', () => {
  // Negative 1: a missing description must not create a transaction
  test('saving with an empty description does not add a transaction', async ({ page }) => {
    const { expenses } = await openExpensesSeeded(page);

    await expenses.addExpense({ description: '', amount: '42.42', category: 'Food' });

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    expect(await expenses.totalValue()).toBe(SEED.totalPerMonth);
  });

  // Negative 2: a missing amount must not create a transaction
  test('saving with an empty amount does not add a transaction', async ({ page }) => {
    const { expenses } = await openExpensesSeeded(page);

    await expenses.addExpense({ description: 'Negative empty amount', amount: '', category: 'Food' });

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.rowByDescription('Negative empty amount')).toHaveCount(0);
    expect(await expenses.totalValue()).toBe(SEED.totalPerMonth);
  });

  // Negative 3: a search term that matches nothing shows the empty state
  test('searching for an unknown term shows the empty state and no rows', async ({ page }) => {
    const { expenses } = await openExpensesSeeded(page);

    await expenses.searchInput.fill('zzzz-no-such-transaction');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Negative 4: a term longer than the posted description must not match it (batch4 dataset)
  const overLong = PADDED_SEARCH_CASES.find((c) => c.expectedRows === 0)!;
  test(`search ${overLong.title} returns no rows`, async ({ page }) => {
    const { expenses } = await openExpensesSeeded(page);

    await expenses.addExpense({ description: overLong.description, amount: overLong.amount, category: 'Food' });
    await expect(expenses.rowByDescription(overLong.description)).toHaveCount(1);

    await expenses.searchInput.fill(overLong.term);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Negative 5: an expense dated in February must not appear in the March view
  test('expense dated in another month is not listed in the selected month', async ({ page }) => {
    const { expenses } = await openExpensesSeeded(page);

    await expenses.addExpense({
      description: 'Negative February posting',
      amount: '12.12',
      category: 'Food',
      date: '2026-02-12',
    });

    await expect(expenses.rowByDescription('Negative February posting')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    expect(await expenses.totalValue()).toBe(SEED.totalPerMonth);
  });
});
