import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  FILTER_SEED,
  SORT_SWITCH_SCENARIOS,
  SEARCH_VARIANT_SCENARIOS,
  FILTER_PERSISTENCE_SCENARIO,
  ADD_UNDER_FILTER_SCENARIOS,
} from './data/expensesStateInteractionScenarios';

/**
 * Happy paths driven by tests/data/expensesStateInteractionScenarios.ts.
 * Seeded rows are deterministic (Math.random = 0) but only unique "QA-" rows are asserted.
 * Excluded on purpose: trailing-space search (characterization, policy unconfirmed)
 * and partial-date search (seeded rows also match; covered by existing date-fragment test).
 */
test.describe('Expenses — state interaction happy paths', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    for (const row of FILTER_SEED) {
      await expenses.addExpense(row);
    }
    await expenses.searchInput.fill('QA-');
    await expect(expenses.rows).toHaveCount(FILTER_SEED.length);
  });

  const descriptions = () => expenses.rows.locator('td:nth-child(2)');

  // Sort column switching: a new column starts at desc, same column toggles.
  for (const s of SORT_SWITCH_SCENARIOS) {
    test(`sort switching ${s.id}: ${s.purpose}`, async () => {
      for (const column of s.clicks) {
        await expenses.sortBy(column);
      }
      if (s.expectedOrder) {
        await expect(descriptions()).toHaveText(s.expectedOrder);
      }
      if (s.expectedFirst) {
        await expect(descriptions().first()).toHaveText(s.expectedFirst);
      }
      if (s.expectedLast) {
        await expect(descriptions().last()).toHaveText(s.expectedLast);
      }
    });
  }

  // Search by category name, case-insensitive (only scenarios with a stable outcome).
  for (const s of SEARCH_VARIANT_SCENARIOS.filter((x) => x.id === 'srch-category-name' || x.id === 'srch-category-upper')) {
    test(`search variant ${s.id}: ${s.purpose}`, async () => {
      await expenses.searchInput.fill(s.query);
      for (const d of s.expectVisible) {
        await expect(expenses.rowByDescription(d)).toHaveCount(1);
      }
      for (const d of s.expectHidden) {
        await expect(expenses.rowByDescription(d)).toHaveCount(0);
      }
    });
  }

  test('category + search filter persists across month switch', async () => {
    const s = FILTER_PERSISTENCE_SCENARIO;
    await expenses.addExpense(s.extra);
    await expenses.categoryFilter.selectOption(s.filter.category);
    await expenses.searchInput.fill(s.filter.query);
    await expect(expenses.rowByDescription('QA-Beta')).toHaveCount(1);

    await expenses.selectMonth(s.otherMonth);
    for (const d of s.expectVisibleInOtherMonth) {
      await expect(expenses.rowByDescription(d)).toHaveCount(1);
    }
    for (const d of s.expectHiddenInOtherMonth) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
    await expect(expenses.rows).toHaveCount(s.exactCountInOtherMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.exactTotalInOtherMonth)}`);

    await expenses.selectMonth('Mar');
    for (const d of s.expectVisibleBackInMarch) {
      await expect(expenses.rowByDescription(d)).toHaveCount(1);
    }
    for (const d of s.expectHiddenBackInMarch) {
      await expect(expenses.rowByDescription(d)).toHaveCount(0);
    }
  });

  // Adding while a filter is active: row is booked but shown only if it passes the filter.
  for (const s of ADD_UNDER_FILTER_SCENARIOS) {
    test(`add under filter ${s.id}: ${s.purpose}`, async () => {
      await expenses.categoryFilter.selectOption(s.filter.category);
      await expenses.searchInput.fill(s.filter.query);
      await expect(expenses.rows).toHaveCount(s.countBefore);

      await expenses.addExpense(s.add);

      await expect(expenses.rowByDescription(s.add.description)).toHaveCount(s.visibleImmediately ? 1 : 0);
      await expect(expenses.rows).toHaveCount(s.countAfter);

      await expenses.categoryFilter.selectOption('All');
      await expect(expenses.rowByDescription(s.add.description)).toHaveCount(s.visibleAfterAll ? 1 : 0);
    });
  }
});
