import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_SEED, SEARCH_FIELD_SCOPE_SCENARIOS } from './data/expensesFormSessionScenarios';

/**
 * Negative paths complementing tests/expenses.form.session.spec.ts (PR #167).
 * Expectations come from the datasets and from the behaviour documented there
 * (search matches description/category/date text only; search + category filter
 * are ANDed; save returns early when description or amount is empty).
 * Not executed: static review against ExpensesPage / expensesSetup only.
 */
test.describe('Expenses — negative form and search scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  const scope = (id: string) => SEARCH_FIELD_SCOPE_SCENARIOS.find((x) => x.id === id)!;

  // Fails if search starts matching the amount column.
  test('searching an amount value finds nothing because amounts are not searchable', async () => {
    const s = scope('srch-amount-not-searchable');
    for (const row of FILTER_SEED) await expenses.addExpense(row);
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    for (const d of s.expectHidden) await expect(expenses.rowByDescription(d)).toHaveCount(0);
  });

  // Fails if search starts matching the currency-formatted text.
  test('searching currency-formatted text finds nothing', async () => {
    const s = scope('srch-dollar-sign');
    for (const row of FILTER_SEED) await expenses.addExpense(row);
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    for (const d of s.expectHidden) await expect(expenses.rowByDescription(d)).toHaveCount(0);
  });

  // Fails if a no-match search leaves rows, a non-zero count or a non-zero total.
  test('searching a non-existent term shows the empty state with 0 transactions and $0.00 total', async () => {
    await expenses.searchInput.fill('zzz-no-such-expense');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText(/^0 transactions?$/);
    await expect(expenses.total).toContainText('$0.00');
  });

  // Fails if search and category filter stop being ANDed (QA-Alpha is Food, filter is Shopping).
  test('a search matching only a Food row is empty when the Shopping category filter is applied', async () => {
    for (const row of FILTER_SEED) await expenses.addExpense(row);
    await expenses.searchInput.fill('QA-Alpha');
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(1);

    await expenses.categoryFilter.selectOption('Shopping');

    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });

  // Fails if an all-empty save adds a row or closes the form.
  test('saving with both description and amount empty keeps the form open and adds no row', async () => {
    await expenses.addExpense({ description: '', amount: '' });

    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.descriptionInput).toHaveValue('');
    await expect(expenses.amountInput).toHaveValue('');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });
});
