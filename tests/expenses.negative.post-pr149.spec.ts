import { test, expect } from '@playwright/test';
import { ExpensesPage, usd } from './pages/ExpensesPage';
import { openExpensesSeeded, SEED } from './helpers/expensesSetup';
import {
  OUT_OF_RANGE_ISOLATION_SCENARIOS,
  REJECT_THEN_VALID_SCENARIOS,
  MULTI_MONTH_ISOLATION_SCENARIOS,
  SEARCH_POSTED_LINE_SCENARIOS,
} from './data/expensesPostPr149Scenarios';

/**
 * Negative tests for the datasets added in PR #186
 * (tests/data/expensesPostPr149Scenarios.ts): things that must NOT happen.
 * Expected behaviour was checked against src/App.jsx (month filter is
 * `date.startsWith("2026-MM")`; search is a lower-cased substring match).
 * Not executed when written.
 */
const pick = <T extends { id: string }>(list: T[], id: string): T => {
  const s = list.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scenario ${id}`);
  return s;
};

test.describe('Expenses — negative scenarios (post PR #149 datasets)', () => {
  let expenses: ExpensesPage;

  test.beforeEach(async ({ page }) => {
    ({ expenses } = await openExpensesSeeded(page));
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);
  });

  /** Every seeded month must still show the baseline and not list the description. */
  async function expectNoSeededMonthShows(description: string, count: number, total: number) {
    for (const month of ['Jan', 'Feb', 'Mar'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rowByDescription(description)).toHaveCount(0);
      await expect(expenses.rows).toHaveCount(count);
      await expect(expenses.total).toHaveText(`Total: ${usd(total)}`);
    }
  }

  test('a Dec 31 2025 posting must not leak into January', async () => {
    const s = pick(OUT_OF_RANGE_ISOLATION_SCENARIOS, 'oor-dec-31-2025');
    await expenses.addExpense(s.posting);

    await expectNoSeededMonthShows(s.posting.description, s.expectedPerMonth.count, s.expectedPerMonth.total);
  });

  test('a March 2025 posting must not mix into March 2026', async () => {
    const s = pick(OUT_OF_RANGE_ISOLATION_SCENARIOS, 'oor-same-month-prior-year');
    await expenses.addExpense(s.posting);

    await expectNoSeededMonthShows(s.posting.description, s.expectedPerMonth.count, s.expectedPerMonth.total);
  });

  test('a rejected empty-description save must not leave a row behind the next valid save', async () => {
    const s = pick(REJECT_THEN_VALID_SCENARIOS, 'rtv-empty-desc-then-valid');
    await expenses.addExpense(s.rejected);
    // Rejected: form stays open and nothing is booked
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);

    await expenses.addExpense(s.valid);

    await expect(expenses.rows).toHaveCount(s.expectedCount);
    await expect(expenses.rowByDescription(s.valid.description)).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  test('a rejected empty-amount save must not be booked alongside the next valid save', async () => {
    const s = pick(REJECT_THEN_VALID_SCENARIOS, 'rtv-empty-amount-then-valid');
    await expenses.addExpense(s.rejected);
    await expect(expenses.rows).toHaveCount(SEED.transactionsPerMonth);

    await expenses.addExpense(s.valid);

    await expect(expenses.rows).toHaveCount(s.expectedCount);
    await expect(expenses.rowByDescription(s.rejected.description)).toHaveCount(0);
    await expect(expenses.rowByDescription(s.valid.description)).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });

  test('Jan and Feb postings must not leak into March or into each other', async () => {
    const s = pick(MULTI_MONTH_ISOLATION_SCENARIOS, 'mm-jan-feb-not-mar');
    for (const posting of s.postings) {
      await expenses.addExpense(posting);
    }

    for (const month of ['Jan', 'Feb', 'Mar'] as const) {
      await expenses.selectMonth(month);
      await expect(expenses.rows).toHaveCount(s.expected[month].count);
      await expect(expenses.total).toHaveText(`Total: ${usd(s.expected[month].total)}`);
      // A posting is listed only in its own month
      for (const posting of s.postings) {
        await expect(expenses.rowByDescription(posting.description)).toHaveCount(
          posting.month === month ? 1 : 0,
        );
      }
    }
  });
});

test.describe('Expenses — negative search on a freshly posted line', () => {
  test('regex metacharacters in the search are matched literally, not as a pattern', async ({ page }) => {
    const { expenses } = await openExpensesSeeded(page);
    const s = pick(SEARCH_POSTED_LINE_SCENARIOS, 'sp-regex-chars');
    await expenses.addExpense(s.posting);

    await expenses.searchInput.fill(s.search);

    // As a regex "(a+b)" would match "a"/"ab" in many seeded rows; literal matching leaves only the new line
    await expect(expenses.rows).toHaveCount(s.expectedRows);
    await expect(expenses.rowByDescription(s.posting.description)).toHaveCount(1);
    await expect(expenses.total).toHaveText(`Total: ${usd(s.expectedTotal)}`);
  });
});
