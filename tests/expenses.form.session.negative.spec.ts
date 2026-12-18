import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import { FILTER_SEED } from './data/expensesFilterSortScenarios';
import {
  SEARCH_EDGE_SCENARIOS,
  EMPTY_DATE_SCENARIO,
} from './data/expensesFormSessionScenarios';

/**
 * Negative scenarios for the datasets in expensesFormSessionScenarios.ts.
 * Not executed when written; expectations come from the dataset (derived from
 * ExpensesTab in src/App.jsx). Empty-date and untrimmed-search tests characterize
 * current behaviour; the desired policy is unconfirmed.
 */
test.describe('Expenses — negative search edges and empty date', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    for (const row of FILTER_SEED) {
      await expenses.addExpense(row);
    }
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(1);
  });

  const edge = (id: string) => SEARCH_EDGE_SCENARIOS.find(s => s.id === id)!;

  // Negative 1 — amounts are not part of the searchable text.
  // Fails if search starts matching the amount column (or a seeded row text).
  test('searching an amount value matches no row', async () => {
    const s = edge('edge-amount-not-searchable');
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.exactCount!);
    for (const description of s.expectHidden) {
      await expect(expenses.rowByDescription(description)).toHaveCount(0);
    }
  });

  // Negative 2 — regex metacharacters are literal.
  // Fails if the query is interpreted as a regular expression ("QA-.*" would match QA rows).
  test('a regex-like search "QA-.*" is treated literally and matches nothing', async () => {
    const s = edge('edge-regex-literal');
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.exactCount!);
    for (const description of s.expectHidden) {
      await expect(expenses.rowByDescription(description)).toHaveCount(0);
    }
  });

  // Negative 3 — an unbalanced "(" must not break the page.
  // Fails if the search throws (e.g. invalid regex) and the ledger/heading disappear.
  test('an unbalanced "(" search shows the empty state without breaking the page', async () => {
    const s = edge('edge-paren-no-error');
    await expenses.searchInput.fill(s.query);

    await expect(expenses.heading).toBeVisible();
    await expect(expenses.searchInput).toHaveValue(s.query);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.exactCount!);
  });

  // Negative 4 — leading space is not trimmed (characterization of current behaviour).
  // Fails if the query gets trimmed and QA-Alpha becomes visible.
  test('a search with a leading space does not match QA-Alpha', async () => {
    const s = edge('edge-leading-space');
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.exactCount!);
  });

  // Negative 5 — a row with a cleared date is accepted but belongs to no month
  // (characterization; assumed desired policy is to reject).
  // Fails if the row appears in any month, or if the per-month count changes.
  test('an expense saved with an empty date is hidden in every month', async () => {
    const s = EMPTY_DATE_SCENARIO;
    // March (default month) holds the 15 seeded rows plus the 3 QA rows
    await expect(expenses.transactionCount).toHaveText('18 transactions');

    await expenses.openForm();
    await expenses.dateInput.fill(s.input.date!);
    await expenses.descriptionInput.fill(s.input.description);
    await expenses.amountInput.fill(s.input.amount);
    await expenses.formCategorySelect.selectOption(s.input.category!);
    await expenses.saveButton.click();

    for (const month of s.hiddenIn) {
      await expenses.selectMonth(month);
      await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    }
    // Count in March is unchanged by the undated row
    await expenses.selectMonth('Mar');
    await expect(expenses.transactionCount).toHaveText('18 transactions');
  });
});
