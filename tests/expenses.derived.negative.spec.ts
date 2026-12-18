import { test, expect, Page, Locator } from '@playwright/test';
import { ExpensesPage } from './pages/ExpensesPage';
import { openExpensesSeeded, goToTab, kpiValue } from './helpers/expensesSetup';
import {
  BUDGET_ALERT_SCENARIOS,
  BUDGET_TOTALS_SCENARIOS,
  SPENT_VS_LAST_MONTH_SCENARIOS,
} from './data/expensesDerivedMetricsScenarios';

/**
 * Negative tests for the derived Charts / Budgets figures: things that must NOT
 * show up or must NOT be counted. Expectations come from
 * tests/data/expensesDerivedMetricsScenarios.ts (derived from src/App.jsx).
 * Not executed when written.
 */

const alertScenario = (id: string) => {
  const s = BUDGET_ALERT_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown alert scenario: ${id}`);
  return s;
};
const totalsScenario = (id: string) => {
  const s = BUDGET_TOTALS_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown budget totals scenario: ${id}`);
  return s;
};

/** The "Budget Alerts" card on the Charts tab (alert rows are rounded-xl, so rounded-2xl is the card). */
function alertsCard(page: Page): Locator {
  return page
    .locator('div.rounded-2xl')
    .filter({ has: page.getByRole('heading', { name: 'Budget Alerts' }) });
}

function alertRows(page: Page): Locator {
  return alertsCard(page).locator('div.p-3.rounded-xl');
}

test.describe('Expenses -> Charts/Budgets derived metrics — negative cases', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
  });

  test('a category at exactly 50% of its budget is not listed in Budget Alerts', async ({ page }) => {
    const s = alertScenario('alert-exactly-50-hidden');
    for (const add of s.adds) await expenses.addExpense(add);
    await expect(expenses.saveButton).toBeHidden();

    await goToTab(page, 'Charts');

    // Only Housing (60%) qualifies; Food sits on the strict > 50 boundary.
    await expect(alertRows(page)).toHaveCount(s.expectedAlerts.length);
    await expect(alertRows(page).first()).toContainText('Housing');
    await expect(alertsCard(page).getByText('Food', { exact: true })).toHaveCount(0);
  });

  test('an expense dated in February does not raise a Budget Alert in the March view', async ({ page }) => {
    const s = alertScenario('alert-month-scoped');
    for (const add of s.adds) await expenses.addExpense(add);
    await expect(expenses.saveButton).toBeHidden();

    await goToTab(page, 'Charts');

    await expect(alertRows(page)).toHaveCount(s.expectedAlerts.length);
    await expect(alertsCard(page).getByText('Food', { exact: true })).toHaveCount(0);
  });

  test('Budget Alerts never shows more than four categories even when six exceed 50%', async ({ page }) => {
    const s = alertScenario('alert-capped-at-four');
    for (const add of s.adds) await expenses.addExpense(add);
    await expect(expenses.saveButton).toBeHidden();

    await goToTab(page, 'Charts');

    await expect(alertRows(page)).toHaveCount(4);
    // Rows are ordered by percentage, highest first.
    for (const [i, entry] of s.expectedAlerts.entries()) {
      const [category, amounts] = entry.split('|');
      await expect(alertRows(page).nth(i)).toContainText(category);
      await expect(alertRows(page).nth(i)).toContainText(amounts);
    }
    // The two lowest qualifying categories are cut off.
    for (const hidden of s.expectedAbsent) {
      await expect(alertsCard(page).getByText(hidden, { exact: true })).toHaveCount(0);
    }
  });

  test('an expense dated in February is not counted in the March Budgets totals', async ({ page }) => {
    const s = totalsScenario('bt-other-month-not-counted');
    for (const add of s.adds) await expenses.addExpense(add);
    await expect(expenses.saveButton).toBeHidden();

    await goToTab(page, 'Budgets');

    await expect(kpiValue(page, 'Total Budget')).toHaveText(s.expectedTotalBudget);
    await expect(kpiValue(page, 'Total Spent')).toHaveText(s.expectedTotalSpent);
    await expect(kpiValue(page, 'Remaining')).toHaveText(s.expectedRemaining);
  });

  test('January has no previous month: no Net Savings sub-text and a flat 0.0% change', async ({ page }) => {
    // Characterization (desired display unconfirmed), see the scenario note.
    const s = SPENT_VS_LAST_MONTH_SCENARIOS.find((x) => x.id === 'svl-jan-no-previous');
    if (!s) throw new Error('Unknown scenario: svl-jan-no-previous');
    for (const add of s.adds) await expenses.addExpense(add);
    await expect(expenses.saveButton).toBeHidden();

    await goToTab(page, 'Charts');
    await expenses.selectMonth(s.viewMonth);

    await expect(kpiValue(page, 'Total Spent')).toHaveText(s.expectedTotalSpent);
    await expect(page.getByText(s.expectedSpentChangeText)).toBeVisible();
    // Net Savings card renders only label + value (no sub-text paragraph) in January.
    await expect(page.getByText('Net Savings', { exact: true }).locator('xpath=..').locator('p')).toHaveCount(2);
  });
});
