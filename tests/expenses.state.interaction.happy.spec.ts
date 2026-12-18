import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  ADD_UNDER_FILTER_SCENARIOS,
  FILTER_PERSISTENCE_SCENARIO,
} from './data/expensesStateInteractionScenarios';

/**
 * Happy-path scenarios for the Expenses filter/search/sort state interactions.
 * Counterpart of expenses.state.interaction.negative.spec.ts; data comes from
 * expensesStateInteractionScenarios.ts. Only unique "QA-" rows are asserted.
 */
test.describe('Expenses — happy-path state interactions', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    for (const row of FILTER_SEED) {
      await expenses.addExpense(row);
    }
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(1);
  });

  // Happy 1 — a row matching the active category + search appears immediately
  test('a Food row added under Food + "QA-" filter appears immediately and raises count and total', async () => {
    const s = ADD_UNDER_FILTER_SCENARIOS.find(x => x.id === 'add-matching-category')!;
    await expenses.categoryFilter.selectOption(s.filter.category);
    await expenses.searchInput.fill(s.filter.query);
    await expect(expenses.rows).toHaveCount(s.countBefore);

    await expenses.addExpense(s.add);

    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(1);
    await expect(expenses.rows).toHaveCount(s.countAfter);
    await expect(expenses.transactionCount).toHaveText('3 transactions');
    // Alpha 10.00 + Gamma 99.99 + new 5.25
    await expect(expenses.total).toContainText(usd(115.24));
  });

  // Happy 2 — filters stay applied across months and the matching row shows in each month
  test('Shopping + "QA-" filter persists across months and shows the right row in each', async () => {
    const s = FILTER_PERSISTENCE_SCENARIO;
    await expenses.addExpense(s.extra);
    await expenses.categoryFilter.selectOption(s.filter.category);
    await expenses.searchInput.fill(s.filter.query);

    await expenses.selectMonth(s.otherMonth);
    await expect(expenses.rowByDescription('QA-FebShop')).toHaveCount(1);
    await expect(expenses.rows).toHaveCount(s.exactCountInOtherMonth);
    await expect(expenses.total).toContainText(usd(s.exactTotalInOtherMonth));

    await expenses.selectMonth('Mar');
    for (const description of s.expectVisibleBackInMarch) {
      await expect(expenses.rowByDescription(description)).toHaveCount(1);
    }
    for (const description of s.expectHiddenBackInMarch) {
      await expect(expenses.rowByDescription(description)).toHaveCount(0);
    }
  });

  // Happy 3 — switching sort column resets direction to descending
  test('sorting Amount twice then Date lists rows by date descending', async () => {
    await expenses.searchInput.fill('QA-');
    await expect(expenses.rows).toHaveCount(3);

    await expenses.sortBy('Amount');
    await expenses.sortBy('Amount');
    await expenses.sortBy('Date');

    // Dates: Beta 03-20, Gamma 03-12, Alpha 03-05
    await expect(expenses.dateCells).toHaveText(['2026-03-20', '2026-03-12', '2026-03-05']);
  });
});
