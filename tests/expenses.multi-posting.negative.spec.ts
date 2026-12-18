import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { PERIOD_SCENARIOS } from './data/expensesScenarios';
import {
  MULTI_CROSS_TAB_SCENARIOS,
  MULTI_PERIOD_ISOLATION_SCENARIOS,
} from './data/expensesMultiPostingScenarios';

/**
 * Negative tests for the datasets added in PR #233. They check what must NOT
 * happen when several postings are combined: no leakage across periods or
 * categories, no float noise in totals, and no effect from rejected input.
 * Not executed by the author of this file; see the PR description.
 */
const find = <T extends { id: string }>(list: T[], id: string): T => {
  const s = list.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — multi-posting negative scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('Jan 31 and Feb 1 postings do not appear in the default March ledger', async () => {
    const { postings } = find(MULTI_PERIOD_ISOLATION_SCENARIOS, 'iso-month-boundary-jan31-feb01');
    for (const p of postings) {
      await expenses.addExpense(p);
      await expect(expenses.descriptionInput).toBeHidden(); // posting was accepted
    }

    for (const p of postings) {
      await expect(expenses.rowByDescription(p.description)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('out-of-range postings (Dec 2025 and Apr 2026) do not change the March ledger', async () => {
    const before = find(PERIOD_SCENARIOS, 'per-before-range').input;
    const after = find(PERIOD_SCENARIOS, 'per-after-range').input;
    for (const input of [before, after]) {
      await expenses.addExpense(input);
      await expect(expenses.descriptionInput).toBeHidden();
    }

    await expect(expenses.rowByDescription(before.description)).toHaveCount(0);
    await expect(expenses.rowByDescription(after.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('Entertainment and Health postings are excluded by the Food category filter', async () => {
    const { postings } = find(MULTI_CROSS_TAB_SCENARIOS, 'xt-two-categories-cents');
    for (const p of postings) {
      await expenses.addExpense(p);
      await expect(expenses.descriptionInput).toBeHidden();
    }

    await expenses.categoryFilter.selectOption('Food');

    for (const p of postings) {
      await expect(expenses.rowByDescription(p.description)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Food.count);
  });

  test('the 0.10 + 0.20 float trap does not leave a float-noise total', async () => {
    const { postings } = find(MULTI_CROSS_TAB_SCENARIOS, 'xt-float-trap-same-category');
    for (const p of postings) {
      await expenses.addExpense(p);
      await expect(expenses.descriptionInput).toBeHidden();
    }

    // 1382 + 0.10 + 0.20 must read exactly $1,382.30, never $1,382.00 or $1,382.30000000000001
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + postings.length);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth + 0.3)}`);
    await expect(expenses.total).not.toHaveText(/\.\d{3,}/);
  });

  test('a rejected empty-amount attempt after valid postings does not change count or total', async () => {
    const { postings } = find(MULTI_CROSS_TAB_SCENARIOS, 'xt-float-trap-same-category');
    for (const p of postings) {
      await expenses.addExpense(p);
      await expect(expenses.descriptionInput).toBeHidden();
    }
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + postings.length);

    // Current control (handleAdd): an empty amount is rejected.
    await expenses.addExpense({ description: 'No amount after postings', amount: '' });

    await expect(expenses.rowByDescription('No amount after postings')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + postings.length);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth + 0.3)}`);
  });
});
