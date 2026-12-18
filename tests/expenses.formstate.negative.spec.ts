import { test, expect } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import type { Month } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab } from './helpers/expensesSetup';
import {
  SEARCH_SCOPE_SCENARIOS,
  ADD_UNDER_FILTER_SCENARIO,
  TAB_RESET_SCENARIOS,
  ODD_INPUT_SCENARIOS,
} from './data/expensesFormStateScenarios';

type AddArg = Parameters<ExpensesPage['addExpense']>[0];

/**
 * Negative scenarios built on tests/data/expensesFormStateScenarios.ts:
 * rows that must NOT be visible, filters that must NOT persist, input that is not booked
 * in any month. Expectations assert on the unique "QA-" rows only (seeded rows are stubbed
 * with Math.random = 0 but unrelated to these descriptions).
 */
test.describe('Expenses — negative form-state, search scope and tab reset', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
  });

  // Would fail if search ignored the selected month and leaked rows from other dates/months
  test('a date query for another month finds nothing in the selected month', async () => {
    const s = SEARCH_SCOPE_SCENARIOS.find((x) => x.id === 'scope-other-month-date')!;
    for (const row of s.seed) await expenses.addExpense(row as AddArg);
    await expenses.selectMonth(s.month);

    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Would fail if a lone space were ignored as an empty query (all rows shown)
  test('a lone-space search hides descriptions without a space', async () => {
    const s = SEARCH_SCOPE_SCENARIOS.find((x) => x.id === 'scope-single-space')!;
    for (const row of s.seed) await expenses.addExpense(row as AddArg);
    await expenses.selectMonth(s.month);

    await expenses.searchInput.fill(s.query);

    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
    for (const d of s.expectVisible) {
      await expect(expenses.rowByDescription(d)).toHaveCount(1);
    }
  });

  // Would fail if a new row ignored the active category filter or changed the footer
  test('a row added under a non-matching filter stays hidden until the filter is cleared', async () => {
    const s = ADD_UNDER_FILTER_SCENARIO;
    await expenses.selectMonth(s.month);
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query);

    await expenses.addExpense(s.add as AddArg);

    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectCountAfterAdd);
    await expect(expenses.transactionCount).toHaveText('0 transactions');

    // Control: the row was booked, it just does not match the filter
    await expenses.categoryFilter.selectOption('All');
    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(1);
  });

  // Would fail if category filter / query survived leaving the Expenses tab
  test('category filter and search do not persist after visiting another tab', async ({ page }) => {
    const s = TAB_RESET_SCENARIOS.find((x) => x.id === 'tab-reset-filters-after-charts')!;
    for (const row of s.seed) await expenses.addExpense(row as AddArg);
    await expenses.selectMonth(s.month);
    await expenses.categoryFilter.selectOption(s.category);
    await expenses.searchInput.fill(s.query);
    // The Health filter hides the seeded Food row
    await expect(expenses.rowByDescription(s.seed[0].description)).toHaveCount(0);

    await goToTab(page, s.detourTab);
    await expenses.navigate();
    await expenses.selectMonth(s.month);

    await expect(expenses.categoryFilter).toHaveValue('All');
    await expect(expenses.searchInput).toHaveValue('');
    for (const d of s.expectVisibleAfterReturn) {
      await expect(expenses.rowByDescription(d)).toHaveCount(1);
    }
  });

  // Would fail if a row with a cleared date were listed under a month
  // (characterization: handleAdd does not validate the date; unverified in a browser)
  test('a row saved with a cleared date is not listed in any month', async () => {
    const s = ODD_INPUT_SCENARIOS.find((x) => x.id === 'odd-cleared-date')!;
    await expenses.openForm();
    await expenses.dateInput.fill(s.input.date ?? '');
    await expenses.descriptionInput.fill(s.input.description);
    await expenses.amountInput.fill(s.input.amount);
    await expenses.saveButton.click();

    for (const month of ['Jan', 'Feb', 'Mar'] as Month[]) {
      await expenses.selectMonth(month);
      await expenses.searchInput.fill(s.input.description);
      await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    }
  });
});
