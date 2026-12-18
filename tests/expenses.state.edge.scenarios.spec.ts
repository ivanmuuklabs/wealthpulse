import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { FILTER_SEED } from './data/expensesFilterSortScenarios';
import {
  SORT_TYPE_SEED,
  TYPE_SORT_SCENARIOS,
  SORT_TOGGLE_SCENARIO,
  SEARCH_EDGE_SCENARIOS,
  FILTER_PERSISTENCE_SCENARIOS,
  FILTERED_FLOAT_TOTAL_SCENARIO,
  FILTERED_MONTH_TOTAL_SCENARIO,
  SAME_DAY_SAME_AMOUNT_SCENARIO,
} from './data/expensesStateEdgeScenarios';

/**
 * Happy paths driven by tests/data/expensesStateEdgeScenarios.ts (PR #114).
 * Only "QA-" tagged rows added in each test are asserted; seeded rows never contain that token.
 * Not executed when written: expectations come from the dataset's reading of ExpensesTab.
 */
const countText = (n: number) => `${n} transaction${n === 1 ? '' : 's'}`;

test.describe('Expenses — sort types, search, filter persistence and filtered totals', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  const descriptionCells = () => expenses.rows.locator('td:nth-child(2)');

  /** Adds the three-row sort seed and narrows the table to it. */
  async function addSortSeed() {
    for (const input of SORT_TYPE_SEED) await expenses.addExpense(input);
    await expenses.searchInput.fill('QA-');
    await expect(expenses.rows).toHaveCount(SORT_TYPE_SEED.length);
  }

  for (const s of TYPE_SORT_SCENARIOS) {
    test(`sort ${s.id}: ${s.purpose}`, async () => {
      await addSortSeed();
      for (let i = 0; i < s.clicks; i++) await expenses.sortBy(s.column);
      await expect(descriptionCells()).toHaveText(s.expectedOrder);
    });
  }

  test(`sort ${SORT_TOGGLE_SCENARIO.id}: ${SORT_TOGGLE_SCENARIO.purpose}`, async () => {
    await addSortSeed();
    for (const step of SORT_TOGGLE_SCENARIO.steps) {
      for (let i = 0; i < step.clicks; i++) await expenses.sortBy(step.column);
    }
    await expect(descriptionCells()).toHaveText(SORT_TOGGLE_SCENARIO.expectedOrder);
  });

  // Happy-path search variants (no-match cases like untrimmed/regex queries are edge cases, not covered here)
  for (const s of SEARCH_EDGE_SCENARIOS.filter((x) => x.expectVisible.length > 0)) {
    test(`search ${s.id}: ${s.purpose}`, async () => {
      for (const input of FILTER_SEED) await expenses.addExpense(input);
      await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth + FILTER_SEED.length);

      await expenses.searchInput.fill(s.query);

      for (const d of s.expectVisible) await expect(expenses.rowByDescription(d)).toHaveCount(1);
      for (const d of s.expectHidden) await expect(expenses.rowByDescription(d)).toHaveCount(0);
    });
  }

  test('search srch-clear-restores: clearing a no-match search restores the rows', async () => {
    const s = SEARCH_EDGE_SCENARIOS.find((x) => x.id === 'srch-clear-restores')!;
    for (const input of FILTER_SEED) await expenses.addExpense(input);
    await expenses.searchInput.fill(s.query);
    await expect(expenses.emptyState).toBeVisible();

    await expenses.searchInput.fill('');
    await expect(expenses.emptyState).toHaveCount(0);
    for (const input of FILTER_SEED) {
      await expect(expenses.rowByDescription(input.description)).toHaveCount(1);
    }
  });

  for (const s of FILTER_PERSISTENCE_SCENARIOS) {
    test(`filters ${s.id}: ${s.purpose}`, async () => {
      for (const input of s.seed) await expenses.addExpense(input);
      await expenses.categoryFilter.selectOption(s.category);
      await expenses.searchInput.fill(s.query);
      await expect(expenses.rowByDescription(s.seed[0].description)).toHaveCount(1);

      await expenses.selectMonth(s.switchTo);
      await expect(expenses.categoryFilter).toHaveValue(s.expectFiltersStillSet.category);
      await expect(expenses.searchInput).toHaveValue(s.expectFiltersStillSet.query);

      // A matching row added in the other month is listed; the March row is not
      await expenses.addExpense(s.addedInSwitchedMonth);
      await expect(expenses.rowByDescription(s.addedInSwitchedMonth.description)).toHaveCount(1);
      await expect(expenses.rowByDescription(s.seed[0].description)).toHaveCount(0);
    });
  }

  test(`filtered total ${FILTERED_FLOAT_TOTAL_SCENARIO.id}: ${FILTERED_FLOAT_TOTAL_SCENARIO.purpose}`, async () => {
    const s = FILTERED_FLOAT_TOTAL_SCENARIO;
    for (const input of s.inputs) await expenses.addExpense(input);
    await expenses.searchInput.fill(s.search);
    await expect(expenses.rows).toHaveCount(s.all.count);
    await expect(expenses.transactionCount).toHaveText(countText(s.all.count));
    await expect(expenses.total).toHaveText(`Total: ${usd(s.all.total)}`);

    await expenses.categoryFilter.selectOption('Utilities');
    await expect(expenses.rows).toHaveCount(s.utilitiesOnly.count);
    await expect(expenses.transactionCount).toHaveText(countText(s.utilitiesOnly.count));
    await expect(expenses.total).toHaveText(`Total: ${usd(s.utilitiesOnly.total)}`);
  });

  test(`filtered total ${FILTERED_MONTH_TOTAL_SCENARIO.id}: ${FILTERED_MONTH_TOTAL_SCENARIO.purpose}`, async () => {
    const s = FILTERED_MONTH_TOTAL_SCENARIO;
    // The form saves into the month of the chosen date; each month is checked after adding all rows
    for (const input of s.inputs) await expenses.addExpense(input);
    await expenses.searchInput.fill(s.search);

    for (const e of s.expected) {
      await expenses.selectMonth(e.month);
      await expect(expenses.rows).toHaveCount(e.count);
      await expect(expenses.transactionCount).toHaveText(countText(e.count));
      await expect(expenses.total).toHaveText(`Total: ${usd(e.total)}`);
    }
  });

  test(`same day ${SAME_DAY_SAME_AMOUNT_SCENARIO.id}: ${SAME_DAY_SAME_AMOUNT_SCENARIO.purpose}`, async () => {
    const s = SAME_DAY_SAME_AMOUNT_SCENARIO;
    for (const input of s.inputs) await expenses.addExpense(input);
    await expenses.searchInput.fill(s.search);

    await expect(expenses.rows).toHaveCount(s.expectedCount);
    for (const input of s.inputs) {
      await expect(expenses.rowByDescription(input.description)).toHaveCount(1);
    }
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });
});
