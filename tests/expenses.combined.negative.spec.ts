import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  SEARCH_FILTER_POSTING_CASES,
  FILTER_PERIOD_POSTING_CASES,
  COUNT_LABEL_CASES,
} from './data/expenses.combined.scenarios';

/**
 * Negative scenarios built on the combined-state datasets (PR #232): a posting that
 * must NOT show up (wrong filter, wrong period, wrong search term).
 * Not executed when written: seeded Feb/Jan figures are assumed equal to March's.
 */
test.describe('Expenses — combined-state negative scenarios', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  // Fails if the list ignores the category filter for a line posted while search is active.
  test('a posting matching the search but not the category filter stays hidden, then appears once the filter is cleared', async () => {
    const c = SEARCH_FILTER_POSTING_CASES[1];
    await expenses.categoryFilter.selectOption(c.activeFilter);
    await expenses.searchInput.fill(c.searchTerm);
    await expect(expenses.emptyState).toBeVisible();

    await expenses.addExpense(c.posting);
    await expect(expenses.saveButton).toBeHidden(); // accepted

    await expect(expenses.rowByDescription(c.posting.description)).toHaveCount(0);
    await expect(expenses.rows).toHaveCount(c.expectedRows);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(c.expectedTotal)}`);

    // The line was saved, only hidden by the filter
    await expenses.categoryFilter.selectOption('All');
    await expect(expenses.rowByDescription(c.posting.description)).toHaveCount(1);
  });

  // Fails if a posting dated in another month leaks into the month being viewed.
  for (const c of FILTER_PERIOD_POSTING_CASES) {
    test(`${c.activeFilter} posting dated in ${c.month} does not change the March filtered view`, async () => {
      await expenses.categoryFilter.selectOption(c.activeFilter);
      const seeded = SEED.byCategory[c.activeFilter];
      await expect(expenses.rows).toHaveCount(seeded.count);

      // Posted while March is selected, but dated in another month
      await expenses.addExpense(c.posting);
      await expect(expenses.saveButton).toBeHidden();

      await expect(expenses.rowByDescription(c.posting.description)).toHaveCount(0);
      await expect(expenses.rows).toHaveCount(seeded.count);
      await expect(expenses.total).toHaveText(`Total: ${usd(seeded.total)}`);
    });
  }

  // Fails if a posting changes the figures of a month it was not dated in.
  test('a Housing posting dated in February leaves the January filtered view at its seeded figures', async () => {
    const c = FILTER_PERIOD_POSTING_CASES[0];
    await expenses.categoryFilter.selectOption(c.activeFilter);
    await expenses.addExpense(c.posting);
    await expect(expenses.saveButton).toBeHidden();

    await expenses.selectMonth(c.untouchedMonth);
    await expect(expenses.rows).toHaveCount(SEED.byCategory.Housing.count);
    await expect(expenses.rowByDescription(c.posting.description)).toHaveCount(0);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.byCategory.Housing.total)}`);
  });

  // Fails if search matches a term that was posted under a different term (stale/loose matching).
  test('searching a batch term finds nothing when only a different term was posted', async () => {
    const posted = COUNT_LABEL_CASES[0]; // 'Omega-solo'
    const other = COUNT_LABEL_CASES[1]; // 'Zeta-batch'
    await expenses.addExpense(posted.postings[0]);
    await expect(expenses.saveButton).toBeHidden();

    await expenses.searchInput.fill(other.term);
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  });
});
