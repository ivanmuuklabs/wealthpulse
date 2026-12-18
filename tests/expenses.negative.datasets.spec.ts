import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  PRECISION_AMOUNT_CASES,
  SPECIAL_CHAR_DESCRIPTION_CASES,
  SEARCH_SYMBOL_CASES,
} from './data/expenses.critical.scenarios.more';

/**
 * Negative tests over tests/data/expenses.critical.scenarios.more.ts (PR #177).
 * The datasets are all `verified: false`: expectations are unobserved and must be
 * confirmed on the first run. Not executed when written.
 */
test.describe('Expenses — negative scenarios (PR #177 datasets)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if search symbols are interpreted as wildcards/regex and match seeded rows.
  test('search symbols (. * % _) are literal and match nothing in the seed', async () => {
    for (const c of SEARCH_SYMBOL_CASES) {
      await expenses.searchInput.fill(c.term);
      await expect(expenses.emptyState, c.title).toBeVisible();
      await expect(expenses.transactionCount, c.title).toHaveText(`${c.expectedRows} transactions`);
      await expect(expenses.total, c.title).toHaveText(`Total: ${usd(c.expectedTotal)}`);
    }
  });

  // Fails if '.' behaves as a wildcard and matches a freshly posted row without a dot.
  test('a "." search does not match a newly posted description that has no dot', async () => {
    const c = PRECISION_AMOUNT_CASES[0];
    await expenses.addExpense({ description: c.description, amount: c.amount, category: c.category, date: c.date });
    await expect(expenses.rowByDescription(c.description)).toHaveCount(1);

    await expenses.searchInput.fill('.');
    await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
    await expect(expenses.emptyState).toBeVisible();
  });

  // Fails if a posted March amount leaks into another period's list or total.
  test('a precision-amount posting in March does not change Feb or Jan', async () => {
    const c = PRECISION_AMOUNT_CASES[2];
    await expenses.addExpense({ description: c.description, amount: c.amount, category: c.category, date: c.date });
    await expenses.selectMonth(c.month);
    await expect(expenses.rowByDescription(c.description)).toHaveCount(1);

    for (const month of ['Feb', 'Jan'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rowByDescription(c.description)).toHaveCount(0);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
    }
  });

  // Fails if entities are decoded/rendered, so the row shows bold text instead of the literal string.
  test('HTML-entity text in a description is not decoded or rendered', async () => {
    const c = SPECIAL_CHAR_DESCRIPTION_CASES.find((d) => d.title === 'HTML entity text')!;
    await expenses.addExpense({ description: c.description, amount: '10' });

    const row = expenses.rowByDescription(c.description);
    await expect(row).toHaveCount(1);
    await expect(row.locator('b')).toHaveCount(0);
  });

  // Fails if '%', backslash or non-Latin text is altered, or an empty-amount submit is wrongly accepted.
  test('rejected empty-amount submit posts nothing, then special-char descriptions stay verbatim', async () => {
    await expenses.openForm();
    await expenses.descriptionInput.fill('No amount given'); // amount left empty
    await expenses.saveButton.click();
    await expect(expenses.descriptionInput).toBeVisible(); // form stays open
    await expect(expenses.rowByDescription('No amount given')).toHaveCount(0);

    for (const c of SPECIAL_CHAR_DESCRIPTION_CASES.filter((d) => d.title !== 'HTML entity text')) {
      await expenses.addExpense({ description: c.description, amount: '5' });
      await expect(expenses.rowByDescription(c.description), c.title).toHaveCount(1);
    }
  });
});
