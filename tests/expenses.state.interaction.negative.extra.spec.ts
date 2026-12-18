import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  ADD_UNDER_FILTER_SCENARIOS,
  FILTER_PERSISTENCE_SCENARIO,
} from './data/expensesStateInteractionScenarios';

/**
 * Additional negative scenarios complementing the happy-path spec (PR #129) and
 * expenses.state.interaction.negative.spec.ts. Only unique "QA-" rows are asserted.
 */
test.describe('Expenses — extra negative state interactions', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    for (const row of FILTER_SEED) {
      await expenses.addExpense(row);
    }
    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(1);
  });

  // Negative 1 — a hidden row must not change the visible count or total
  test('a row hidden by the active search leaves count and total unchanged', async () => {
    const s = ADD_UNDER_FILTER_SCENARIOS.find(x => x.id === 'add-not-matching-search')!;
    await expenses.categoryFilter.selectOption(s.filter.category);
    await expenses.searchInput.fill(s.filter.query);
    await expect(expenses.transactionCount).toHaveText('2 transactions');
    // Alpha 10.00 + Gamma 99.99
    await expect(expenses.total).toContainText(usd(109.99));

    await expenses.addExpense(s.add);

    await expect(expenses.rowByDescription(s.add.description)).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('2 transactions');
    await expect(expenses.total).toContainText(usd(109.99));
  });

  // Negative 2 — a row dated in another month must not show in the selected month
  test('a Feb-dated row added while March is selected is not shown in March', async () => {
    const s = FILTER_PERSISTENCE_SCENARIO;
    await expenses.addExpense(s.extra);
    await expenses.searchInput.fill('QA-');

    await expect(expenses.rowByDescription('QA-Alpha')).toHaveCount(1);
    await expect(expenses.rowByDescription(s.extra.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(3);
  });

  // Negative 3 — filters kept after returning to March must not leak the Feb row
  test('Shopping + "QA-" filter back in March does not show the Feb row', async () => {
    const s = FILTER_PERSISTENCE_SCENARIO;
    await expenses.addExpense(s.extra);
    await expenses.categoryFilter.selectOption(s.filter.category);
    await expenses.searchInput.fill(s.filter.query);

    await expenses.selectMonth(s.otherMonth);
    await expect(expenses.rowByDescription(s.extra.description)).toHaveCount(1);
    await expenses.selectMonth('Mar');

    for (const description of s.expectHiddenBackInMarch) {
      await expect(expenses.rowByDescription(description)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(1);
  });

  // Negative 4 — QA rows exist only in March, so another month must show the empty state
  test('"QA-" search in Feb shows the empty state', async () => {
    await expenses.selectMonth('Feb');
    await expenses.searchInput.fill('QA-');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
  });

  // Negative 5 — after Amount, Amount, Date the order must be descending, not ascending
  test('Amount, Amount, Date clicks do not leave dates in ascending order', async () => {
    await expenses.searchInput.fill('QA-');
    await expect(expenses.rows).toHaveCount(3);

    await expenses.sortBy('Amount');
    await expenses.sortBy('Amount');
    await expenses.sortBy('Date');

    // Ascending would be Alpha 03-05, Gamma 03-12, Beta 03-20
    await expect(expenses.dateCells).not.toHaveText(['2026-03-05', '2026-03-12', '2026-03-20']);
    await expect(expenses.dateCells.first()).toHaveText('2026-03-20');
  });
});
