import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  FILTER_SEARCH_SCENARIOS,
  REPEATED_REJECT_SCENARIOS,
  WHITESPACE_DESCRIPTION_SCENARIOS,
  NON_POSITIVE_AMOUNT_BOUNDARIES,
} from './data/expensesFilterScenarios';

/**
 * Negative tests built on the datasets added in PR #92 (expensesFilterScenarios.ts).
 * Tests 1-3 assert current, documented behaviour (empty-field rejection, AND filter).
 * Tests 4-5 assert the DESIRED reject policy, which is assumed/unconfirmed; handleAdd
 * currently accepts these inputs, so they use test.fail() and will flag an unexpected
 * pass once the app rejects them (then remove test.fail()).
 */
const pick = <T extends { id: string }>(list: T[], id: string): T => {
  const s = list.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — negative scenarios from PR #92 datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('an empty description rejected five times in a row never changes the ledger', async () => {
    const s = pick(REPEATED_REJECT_SCENARIOS, 'rej-empty-desc-x5');
    for (let i = 0; i < s.attempts; i++) {
      await expenses.addExpense(s.input);
    }

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('an empty amount retried three times is rejected and the description is never posted', async () => {
    const s = pick(REPEATED_REJECT_SCENARIOS, 'rej-empty-amount-x3');
    for (let i = 0; i < s.attempts; i++) {
      await expenses.addExpense(s.input);
    }

    await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a vendor from another category under the Housing filter shows the empty state', async () => {
    const s = pick(FILTER_SEARCH_SCENARIOS, 'fs-housing-netflix');
    await expenses.categoryFilter.selectOption(s.category);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Housing.count);

    await expenses.searchInput.fill(s.search);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('a 50-space description must not be posted', async () => {
    test.fail(true, 'Known gap: description is not trimmed in handleAdd (assumed policy).');
    const s = pick(WHITESPACE_DESCRIPTION_SCENARIOS, 'ws-many-spaces');
    await expenses.addExpense(s.input);

    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('a very large negative amount (-9999999.99) must not be posted', async () => {
    test.fail(true, 'Known gap: handleAdd accepts negative amounts (assumed policy).');
    const s = pick(NON_POSITIVE_AMOUNT_BOUNDARIES, 'np-neg-large');
    await expenses.addExpense(s.input);

    await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
