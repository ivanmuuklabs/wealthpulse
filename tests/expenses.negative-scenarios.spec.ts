import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  EMPTY_RESULT_SCENARIOS,
  OUT_OF_PERIOD_SCENARIOS,
  REJECTED_SAVE_SCENARIOS,
} from './data/expensesNegativeFilterScenarios';

/**
 * Negative tests driven by the datasets added in PR #219. They complement
 * tests/expenses.filter-search-negative.spec.ts (which already covers the
 * 'empty-no-match-under-filter', 'empty-posted-other-category', empty description,
 * empty amount and April-probe cases), so those rows are intentionally not reused.
 * Expected behaviour is taken from the dataset notes (derived from ExpensesTab).
 * Not executed when written.
 */
const emptyScenario = (id: string) => {
  const s = EMPTY_RESULT_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown empty-result scenario ${id}`);
  return s;
};
const outOfPeriod = (id: string) => {
  const s = OUT_OF_PERIOD_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown out-of-period scenario ${id}`);
  return s;
};
const rejected = (id: string) => {
  const s = REJECTED_SAVE_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown rejected-save scenario ${id}`);
  return s;
};

test.describe('Expenses — negative scenarios from PR #219 datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('searching a category name that the active filter excludes shows the empty state', async () => {
    const s = emptyScenario('empty-category-name-outside-filter');
    await expenses.categoryFilter.selectOption(s.filterCategory!);
    await expenses.searchInput.fill(s.searchTerm);

    // Fails if search ignores the category filter and matches Food rows under Housing.
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText(s.expectedCount);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  test('searching the date text of a month that is not displayed shows the empty state', async () => {
    const s = emptyScenario('empty-date-text-other-month');
    await expenses.searchInput.fill(s.searchTerm);

    // Fails if the month restriction is lost when search matches on date text.
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText(s.expectedCount);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  test('an upper-case miss term under a category filter does not create false matches', async () => {
    const s = emptyScenario('empty-search-case-insensitive-miss');
    await expenses.categoryFilter.selectOption(s.filterCategory!);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Transport.count);

    await expenses.searchInput.fill(s.searchTerm);

    // Fails if case folding or filtering leaves stale Transport rows on screen.
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText(s.expectedCount);
  });

  test('a line dated the day before the Jan range does not change the March ledger', async () => {
    const s = outOfPeriod('oop-dec-2025');
    await expenses.addExpense(s.input);

    // The form closes (line accepted) but the March ledger must stay unchanged.
    // Fails if out-of-period lines leak into the displayed month.
    await expect(expenses.descriptionInput).toBeHidden();
    await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  test('saving with both description and amount empty does not post a line', async () => {
    const { input } = rejected('rej-both-empty');
    await expenses.addExpense(input);

    // Form stays open and the ledger is unchanged.
    // Fails if handleAdd stops rejecting fully empty submissions.
    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
