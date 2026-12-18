import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  FORM_REJECTED_KEEPS_FORM_OPEN_SCENARIO,
  FORM_TOGGLE_KEEPS_UNSAVED_INPUT_SCENARIO,
  DASHBOARD_OTHER_MONTH_UNAFFECTED_SCENARIO,
  MONTH_SHARED_ACROSS_TABS_SCENARIO,
} from './data/expensesCrossViewAndLifecycleScenarios';

/**
 * Negative tests for the scenarios added in PR #179 (form rejection, unsaved input,
 * month isolation). Not executed when written; expectations come from the PR's
 * dataset, which derives them from ExpensesTab in src/App.jsx.
 */
test.describe('Expenses — negative cross-view scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('Save with an empty description posts nothing and keeps the form open with the amount', async () => {
    const s = FORM_REJECTED_KEEPS_FORM_OPEN_SCENARIO;
    await expenses.addExpense({ description: s.typed.description, amount: s.typed.amount });

    await expect(expenses.descriptionInput).toBeVisible();
    await expect(expenses.amountInput).toHaveValue(s.expectedAfterSave.amount);
    await expect(expenses.rows).toHaveCount(s.expectedAfterSave.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedAfterSave.total)}`);
  });

  test('Save with an empty amount posts nothing and keeps the typed description', async () => {
    await expenses.addExpense({ description: 'QA-NoAmount', amount: '' });

    await expect(expenses.descriptionInput).toHaveValue('QA-NoAmount');
    await expect(expenses.rowByDescription('QA-NoAmount')).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });

  test('closing the form without Save does not create a row', async () => {
    const s = FORM_TOGGLE_KEEPS_UNSAVED_INPUT_SCENARIO;
    await expenses.openForm();
    await expenses.descriptionInput.fill(s.typed.description);
    await expenses.amountInput.fill(s.typed.amount);

    // Toggle the form closed without saving
    await expenses.addExpenseButton.click();
    await expect(expenses.descriptionInput).toBeHidden();

    await expect(expenses.rowByDescription(s.typed.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expectedFooterWhileViewingMar.count);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedFooterWhileViewingMar.total)}`);
  });

  test('a January-dated expense does not appear in the March view', async () => {
    const s = DASHBOARD_OTHER_MONTH_UNAFFECTED_SCENARIO;
    await expenses.addExpense(s.input);

    // March (still selected) must stay at baseline
    await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(s.expected.Mar.transactionsKpi);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expected.Mar.totalSpent)}`);
  });

  test('a February-dated expense does not appear in the January view', async () => {
    const s = MONTH_SHARED_ACROSS_TABS_SCENARIO;
    await expenses.addExpense(s.input);

    await expenses.selectMonth('Jan');
    await expect(expenses.rowByDescription(s.input.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
