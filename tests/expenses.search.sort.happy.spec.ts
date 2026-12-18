import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  SEARCH_SCENARIOS,
  SORT_SCENARIOS,
  CROSS_PERIOD_SCENARIOS,
  COMBINED_FILTER_SCENARIOS,
} from './data/expensesSearchSortScenarios';

/**
 * Happy paths for the datasets in tests/data/expensesSearchSortScenarios.ts (PR #93).
 * Complements the negative spec from PR #111 and avoids repeating cases already in
 * expenses.search.filter.spec.ts / expenses.sorting.spec.ts.
 * NOT executed when written: verify on first run.
 */
test.describe('Expenses — search, sort and period happy paths', () => {
  let expenses: ExpensesPage;

  const search = (id: string) => SEARCH_SCENARIOS.find((s) => s.id === id)!;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  /** Position of a line (by description) among the visible rows, -1 if absent. */
  const positionOf = async (description: string) =>
    (await expenses.rows.allTextContents()).findIndex((t) => t.includes(description));

  // Fails if search stops treating regex metacharacters literally.
  test('search matches regex metacharacters literally and finds only that line', async () => {
    const s = search('srch-regex-chars-literal');
    for (const line of s.seed!) await expenses.addExpense(line);

    await expenses.searchInput.fill(s.query);
    await expect(expenses.rows).toHaveCount(s.expectedRows!);
    await expect(expenses.rowByDescription('Invoice (draft) [Q1] a+b')).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal!)}`);
  });

  // Fails if a line added in-session is not searchable right away.
  test('a line added in the session is found by search with its amount as total', async () => {
    const s = search('srch-added-line-then-search');
    await expenses.addExpense(s.seed![0]);

    await expenses.searchInput.fill(s.query);
    await expect(expenses.rows).toHaveCount(s.expectedRows!);
    await expect(expenses.rowByDescription('Zeta Consulting')).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal!)}`);
  });

  // Fails if combined category + search drops a Food line whose description equals another category.
  test('search "health" with an added Food line named "Health" returns 3 lines and $41.00', async () => {
    const c = COMBINED_FILTER_SCENARIOS.find((x) => x.id === 'cmb-added-line-category-collision')!;
    await expenses.addExpense(c.seed!);

    await expenses.searchInput.fill(c.query);
    await expect(expenses.rows).toHaveCount(c.expectedRows);
    await expect(expenses.rowByDescription('Health')).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(c.expectedTotal!)}`);
  });

  // Fails if a line added with a Jan/Feb/Mar date is not shown in its own month.
  for (const s of CROSS_PERIOD_SCENARIOS) {
    test(`a line dated in ${s.month} appears in ${s.month} with updated count and total`, async () => {
      await expenses.addExpense(s.input);
      await expenses.selectMonth(s.month);

      await expect(expenses.rowByDescription(s.input.description)).toHaveCount(1);
      await expect(expenses.transactionCount).toHaveText(`${SEED.transactionsPerMonth + 1} transactions`);
      await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth + Number(s.input.amount))}`);
    });
  }

  // Fails if sorting by Amount / Category does not order the added, distinctive lines correctly.
  // (Date scenarios are not included: the dataset assumes the first Date click is desc, while
  // expenses.sorting.spec.ts shows it flips the default newest-first order to oldest-first.)
  for (const s of SORT_SCENARIOS.filter((x) => x.column !== 'Date')) {
    test(`sort: ${s.purpose}`, async () => {
      for (const line of s.seed) await expenses.addExpense(line);
      for (let i = 0; i < s.clicks; i++) await expenses.sortBy(s.column);

      // Order is read from the rendered rows; poll until the re-sort is rendered.
      await expect
        .poll(async () => {
          const [first, second] = await Promise.all(s.expectedOrder.map(positionOf));
          return first >= 0 && second >= 0 && first < second;
        })
        .toBe(true);
    });
  }
});
