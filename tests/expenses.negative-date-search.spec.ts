import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  UNREACHABLE_DATE_SCENARIOS,
  CROSS_FIELD_SEARCH_SCENARIOS,
  MIMIC_FIELD_SCENARIOS,
} from './data/expensesDateAndCrossFieldScenarios';

/**
 * Negative tests for the datasets added in PR #175.
 * Not executed when written; expectations come from the dataset comments and
 * ExpensesTab behaviour described there (date not validated, month filter compares
 * the year, search = description OR category OR date, amounts never searched).
 */
const pick = <T extends { id: string }>(list: T[], id: string): T => {
  const s = list.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — negative: unreachable dates and search misses', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expenses.selectMonth('Mar');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  test('a line posted with a cleared date must be rejected, not accepted into no month', async () => {
    // Desired policy (assumed, unconfirmed): reject. handleAdd currently accepts it,
    // so this is marked test.fail(); remove it once the app validates the date.
    test.fail(true, 'Known gap: handleAdd does not validate the date.');
    const { input } = pick(UNREACHABLE_DATE_SCENARIOS, 'date-cleared-row-vanishes');
    await expenses.addExpense(input);

    // A rejected save keeps the form open instead of silently closing it.
    await expect(expenses.descriptionInput).toBeVisible();
  });

  test('a next-year March line does not appear in March 2026 or in Jan/Feb', async () => {
    const { input, expectedPerMonth, searchTermInMar } = pick(
      UNREACHABLE_DATE_SCENARIOS,
      'date-next-year-same-month',
    );
    await expenses.addExpense(input);

    for (const month of ['Mar', 'Feb', 'Jan'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rows).toHaveCount(expectedPerMonth[month].rows);
      await expect(expenses.total).toHaveText(`Total: ${usd(expectedPerMonth[month].total)}`);
      await expect(expenses.rowByDescription(input.description)).toHaveCount(0);
    }

    await expenses.selectMonth('Mar');
    await expenses.searchInput.fill(searchTermInMar);
    await expect(expenses.emptyState).toBeVisible();
  });

  test('a category filter with no match for the term shows the empty state', async () => {
    // "ent" matches Housing (description) and Entertainment (category), not Transport.
    const s = pick(CROSS_FIELD_SEARCH_SCENARIOS, 'xfield-ent-under-transport-filter');
    await expenses.categoryFilter.selectOption(s.categoryFilter);
    await expenses.searchInput.fill(s.searchTerm);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(s.expectedRows);
  });

  test('searching the posted amount text finds nothing because amounts are not searched', async () => {
    const { input, searchTerm, expectedRows } = pick(MIMIC_FIELD_SCENARIOS, 'mimic-amount-not-matched');
    await expenses.addExpense(input);
    await expect(expenses.rowByDescription(input.description)).toHaveCount(1);

    await expenses.searchInput.fill(searchTerm);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(expectedRows);
  });

  test('searching another month\'s date text in March finds nothing on the seed', async () => {
    // Seed rows in March are dated 2026-03-01, so "2026-02" must not match any of them.
    await expenses.searchInput.fill('2026-02');

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
  });
});
