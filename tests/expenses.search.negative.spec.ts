import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import { SEARCH_EDGE_SCENARIOS } from './data/expensesSearchSortScenarios';

/**
 * Negative tests for the Expenses search box, driven by SEARCH_EDGE_SCENARIOS
 * (tests/data/expensesSearchSortScenarios.ts, PR #143).
 *
 * Expected outcomes are grounded in ExpensesTab in src/App.jsx: the search is a
 * plain, lower-cased `String.includes` on description / category / date (no
 * RegExp, no trimming), so none of these inputs can match a seeded line.
 * Each test fails if the app starts treating the input as a pattern, throws on it,
 * or trims/ignores it and shows rows.
 */
const scenario = (id: string) => {
  const s = SEARCH_EDGE_SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — negative search inputs', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  /** Shared outcome: empty state, zero rows, zero count and zero total. */
  async function expectNoResults() {
    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(0);
    await expect(expenses.transactionCount).toHaveText('0 transactions');
    await expect(expenses.total).toHaveText(`Total: ${usd(0)}`);
  }

  test('a regex wildcard (.*) is matched literally and returns no rows', async () => {
    // Regression caught: input being compiled as a RegExp would match every line.
    await expenses.searchInput.fill(scenario('se-regex-dot-star').search);
    await expectNoResults();
  });

  test('an unbalanced parenthesis does not break the page and returns no rows', async () => {
    // Regression caught: new RegExp('(') would throw and blank the screen.
    await expenses.searchInput.fill(scenario('se-open-paren').search);
    await expectNoResults();
    await expect(expenses.heading).toBeVisible();
    await expect(expenses.searchInput).toBeVisible();
  });

  test('markup in the search box is inert and returns no rows', async ({ page }) => {
    // Regression caught: unescaped rendering/execution of the typed markup.
    let dialogOpened = false;
    page.on('dialog', async (d) => {
      dialogOpened = true;
      await d.dismiss();
    });

    await expenses.searchInput.fill(scenario('se-html-tag').search);
    await expectNoResults();
    await expect(expenses.searchInput).toHaveValue('<script>');
    expect(dialogOpened).toBe(false);
  });

  test('a whitespace-only search is not trimmed and returns no rows', async () => {
    // The search string is used as-is (no trim), so three spaces match no seeded text.
    // Regression caught: trimming it would restore the full ledger.
    await expenses.searchInput.fill(scenario('se-whitespace-only').search);
    await expectNoResults();
  });

  test('a non-ASCII search with no hit shows the empty state', async () => {
    await expenses.searchInput.fill(scenario('se-unicode-no-hit').search);
    await expectNoResults();

    // Clearing it recovers the full seeded ledger.
    await expenses.searchInput.fill('');
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
    await expect(expenses.total).toHaveText(`Total: ${usd(SEED.totalPerMonth)}`);
  });
});
