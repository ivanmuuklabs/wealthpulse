import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  GAP_SEED,
  SEARCH_SCOPE_SCENARIOS,
  FORM_STATE_SCENARIOS,
} from './data/expensesFormDisplaySearchScenarios';

type NewExpense = Parameters<ExpensesPage['addExpense']>[0];

/**
 * Negative scenarios for the datasets in expensesFormDisplaySearchScenarios.ts:
 * rows that must NOT be found or shown. Assertions target the unique "QA-" rows only,
 * because seeded rows are generic.
 * Not executed when written: expectations come from the dataset notes (derived from
 * ExpensesTab in src/App.jsx). Test 4 characterizes a possible defect.
 */
test.describe('Expenses — negative form state and search scope', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
  });

  async function addGapSeed() {
    for (const row of GAP_SEED) {
      await expenses.addExpense(row as NewExpense);
    }
  }

  // Would fail if the search started matching the amount column
  test('searching an amount value finds no rows because amounts are not searchable', async () => {
    await addGapSeed();
    const s = SEARCH_SCOPE_SCENARIOS.find((x) => x.id === 'scope-amount-not-searched')!;
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Would fail if rows from another month leaked into the March search
  test('a February date fragment finds nothing while March is selected', async () => {
    await addGapSeed();
    const s = SEARCH_SCOPE_SCENARIOS.find((x) => x.id === 'scope-other-month-date')!;
    await expenses.searchInput.fill(s.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Would fail if partial category text matched the wrong category (Food) or other months
  test('partial category text "ing" hides the Food row and the February row', async () => {
    await addGapSeed();
    const s = SEARCH_SCOPE_SCENARIOS.find((x) => x.id === 'scope-partial-category')!;
    await expenses.searchInput.fill(s.query);

    for (const d of s.expectVisible) {
      await expect(expenses.rowByDescription(d)).toHaveCount(1);
    }
    for (const d of s.expectHidden) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Would fail if the add form default date were synced to the selected month.
  // Characterization of a possible defect (see dataset note); confirm intent with the product owner.
  test('a row saved with the default date after switching to February is not shown in February', async () => {
    const s = FORM_STATE_SCENARIOS.find((x) => x.id === 'form-default-date-stale-after-month-switch')!;
    await expenses.selectMonth(s.switchTo!);
    await expenses.openForm();
    await expect(expenses.dateInput).toHaveValue(s.expectedFormDate!);

    await expenses.addExpense(s.add as NewExpense);

    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);
  });

  // Would fail if the active category filter did not hide a non-matching saved row
  test('a Shopping row saved under the Food filter stays hidden until the filter is reset', async () => {
    const s = FORM_STATE_SCENARIOS.find((x) => x.id === 'form-save-hidden-by-active-filter')!;
    await expenses.categoryFilter.selectOption(s.activeCategoryFilter!);
    await expenses.addExpense(s.add as NewExpense);

    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);

    // Resetting the filter proves the row was saved, only hidden
    await expenses.categoryFilter.selectOption('All');
    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(1);
  });
});
