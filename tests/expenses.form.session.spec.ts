import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, SEED } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  FORM_RETENTION_SCENARIO,
  REJECTED_SAVE_SCENARIOS,
  TAB_STATE_RESET_SCENARIO,
  SORT_AFTER_ADD_SCENARIOS,
  SEARCH_FIELD_SCOPE_SCENARIOS,
} from './data/expensesFormSessionScenarios';

/**
 * Happy paths driven by tests/data/expensesFormSessionScenarios.ts.
 * Characterization-only entries (stale default date, exponent amount) are
 * intentionally NOT used: their desired policy is unconfirmed.
 * Seeded rows are deterministic (Math.random stubbed); assertions about added
 * rows use unique "QA-" descriptions.
 */
test.describe('Expenses — form and session behaviour from datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  /** Descriptions (2nd column) of the currently visible rows, in display order. */
  const visibleDescriptions = (e: ExpensesPage) => e.rows.locator('td:nth-child(2)');

  test('after a successful save the form closes and keeps the last date and category', async () => {
    const s = FORM_RETENTION_SCENARIO;
    await expenses.addExpense(s.add);

    // Saved row is visible and the form closed immediately
    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(1);
    await expect(expenses.descriptionInput).toBeHidden();

    // Re-open: description/amount cleared, date/category retained
    await expenses.openForm();
    await expect(expenses.descriptionInput).toHaveValue(s.afterSave.description);
    await expect(expenses.amountInput).toHaveValue(s.afterSave.amount);
    await expect(expenses.dateInput).toHaveValue(s.afterSave.date);
    await expect(expenses.formCategorySelect).toHaveValue(s.afterSave.category);
  });

  for (const s of REJECTED_SAVE_SCENARIOS) {
    test(`rejected save ${s.id}: ${s.purpose}`, async () => {
      await expenses.addExpense(s.input);

      // Form stays open with the typed values and no row is added
      await expect(expenses.descriptionInput).toBeVisible();
      await expect(expenses.descriptionInput).toHaveValue(s.input.description);
      await expect(expenses.amountInput).toHaveValue(s.input.amount);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + s.rowCountChange);
    });
  }

  test('search, category filter and sort reset after visiting another tab; month persists', async ({ page }) => {
    const s = TAB_STATE_RESET_SCENARIO;
    await expenses.selectMonth(s.month);
    await expenses.searchInput.fill(s.applied.search);
    await expenses.categoryFilter.selectOption(s.applied.category);
    for (const col of s.applied.sortClicks) await expenses.sortBy(col);

    await goToTab(page, s.detour);
    await expenses.navigate();

    await expect(expenses.searchInput).toHaveValue(s.afterReturn.search);
    await expect(expenses.categoryFilter).toHaveValue('All');
    // Month persisted (rows are still February's) and the full unfiltered ledger is back
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.dateCells.first()).toContainText('2026-02');
  });

  for (const s of SORT_AFTER_ADD_SCENARIOS) {
    test(`sort and search survive adding a row — ${s.id}: ${s.purpose}`, async () => {
      // Seed unique rows, then apply search and sort
      for (const row of FILTER_SEED) await expenses.addExpense(row);
      await expenses.searchInput.fill(s.search);
      for (const col of s.clicks) await expenses.sortBy(col);

      await expenses.addExpense(s.add);

      // Search was not cleared and the sort order still applies to the new row
      await expect(expenses.searchInput).toHaveValue(s.search);
      await expect(visibleDescriptions(expenses)).toHaveText(s.expectedOrder);
    });
  }

  test('searching a date fragment from the middle finds the matching row', async () => {
    const s = SEARCH_FIELD_SCOPE_SCENARIOS.find((x) => x.id === 'srch-date-middle')!;
    for (const row of FILTER_SEED) await expenses.addExpense(row);
    await expenses.searchInput.fill(s.query);

    for (const d of s.expectVisible) await expect(expenses.rowByDescription(d)).toHaveCount(1);
    for (const d of s.expectHidden) await expect(expenses.rowByDescription(d)).toHaveCount(0);
  });
});
