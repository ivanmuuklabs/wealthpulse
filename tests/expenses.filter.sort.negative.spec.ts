import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_SEED } from './data/expensesFilterSortScenarios';

/**
 * Negative paths for the Expenses search / category filter / add form.
 * Behavior derived from ExpensesTab in src/App.jsx:
 *  - handleAdd returns early when description or amount is empty
 *  - search is a plain case-insensitive substring match (not regex, not trimmed)
 *  - category filter and search are ANDed
 */
test.describe('Expenses — negative: invalid input, non-matching search and filters', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  /** Adds the shared three-row QA- seed and waits until all are listed. */
  async function addFilterSeed() {
    for (const input of FILTER_SEED) {
      await expenses.addExpense(input);
    }
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + FILTER_SEED.length);
  }

  test('saving without a description does not add a row and keeps the form open', async () => {
    await expenses.addExpense({ description: '', amount: '42.00', category: 'Food' });

    // Regression caught: handleAdd guard removed -> a blank-description row would be added
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    await expect(expenses.descriptionInput).toBeVisible();
  });

  test('saving without an amount does not add a row and keeps the typed description', async () => {
    await expenses.addExpense({ description: 'QA-NoAmount', amount: '', category: 'Food' });

    // Regression caught: handleAdd guard removed -> a NaN-amount row would be added
    await expect(expenses.rowByDescription('QA-NoAmount')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    await expect(expenses.descriptionInput).toHaveValue('QA-NoAmount');
  });

  test('search treats regex characters literally and returns the empty state', async () => {
    await addFilterSeed();
    await expenses.searchInput.fill('QA-.*');

    // Regression caught: search switched to RegExp matching -> QA- rows would still show
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });

  test('search with a leading space is not trimmed and matches nothing', async () => {
    await addFilterSeed();
    await expenses.searchInput.fill(' QA-Alpha');

    // Regression caught: query silently trimmed -> QA-Alpha would become visible
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  test('category filter with no QA- rows in that category shows the empty state when combined with search', async () => {
    await addFilterSeed();
    // FILTER_SEED only uses Food and Shopping, so Housing + "QA-" must be empty
    await expenses.categoryFilter.selectOption('Housing');
    await expenses.searchInput.fill('QA-');

    // Regression caught: filter and search ORed instead of ANDed -> QA- rows would appear
    await expect(expenses.emptyState).toBeVisible();
    for (const row of FILTER_SEED) {
      await expect(expenses.rowByDescription(row.description)).toHaveCount(0);
    }
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });
});
