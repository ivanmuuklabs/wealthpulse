import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  AMOUNT_SCENARIOS,
  PERIOD_SCENARIOS,
  DESCRIPTION_SCENARIOS,
  BULK_SCENARIO,
  BASELINE,
} from './data/expensesScenarios';

/**
 * Happy paths driven by tests/data/expensesScenarios.ts.
 * Only entries without a `note` (i.e. no assumed policy) are used.
 */
test.describe('Expenses — happy-path scenarios from datasets', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Amounts: each valid amount is shown exactly and moves the total by that amount.
  for (const s of AMOUNT_SCENARIOS.filter((x) => !x.note && !x.id.startsWith('amt-float'))) {
    test(`amount scenario ${s.id}: ${s.purpose}`, async () => {
      await expenses.addExpense(s.input);
      const row = expenses.rowByDescription(s.input.description);
      await expect(row).toHaveCount(1);
      await expect(row.locator('td').nth(3)).toHaveText(`-${usd(Number(s.input.amount))}`);
      await expect(expenses.total).toHaveText(`Total: ${usd(BASELINE.total + Number(s.input.amount))}`);
    });
  }

  test('float-sum trap: 0.10 + 0.20 moves the total by exactly 0.30', async () => {
    const [a, b] = AMOUNT_SCENARIOS.filter((x) => x.id.startsWith('amt-float'));
    await expenses.addExpense(a.input);
    await expenses.addExpense(b.input);
    await expect(expenses.transactionCount).toHaveText(`${BASELINE.count + 2} transactions`);
    await expect(expenses.total).toHaveText(`Total: ${usd(BASELINE.total + 0.3)}`);
  });

  // Period: in-range dates land in the expected month and leave March untouched otherwise.
  for (const s of PERIOD_SCENARIOS.filter((x) => !x.note && x.visibleIn)) {
    test(`period scenario ${s.id}: ${s.purpose}`, async () => {
      await expenses.addExpense(s.input);
      await expenses.selectMonth(s.visibleIn!);
      await expect(expenses.rowByDescription(s.input.description)).toHaveCount(1);
      await expect(expenses.total).toHaveText(`Total: ${usd(BASELINE.total + Number(s.input.amount))}`);
    });
  }

  // Description text: special characters are shown as plain text.
  for (const s of DESCRIPTION_SCENARIOS.filter((x) => !x.note && x.id !== 'desc-search-collision')) {
    test(`description scenario ${s.id}: ${s.purpose}`, async () => {
      await expenses.addExpense(s.input);
      await expect(expenses.rowByDescription(s.input.description)).toHaveCount(1);
      await expect(expenses.transactionCount).toHaveText(`${BASELINE.count + 1} transactions`);
    });
  }

  test('bulk posting: ten 0.10 lines add exactly $1.00', async () => {
    for (const input of BULK_SCENARIO.inputs) {
      await expenses.addExpense(input);
    }
    await expect(expenses.transactionCount).toHaveText(`${BULK_SCENARIO.expectedCount} transactions`);
    await expect(expenses.total).toHaveText(`Total: ${usd(BULK_SCENARIO.expectedTotal)}`);
  });
});
