import { SEED } from '../helpers/expensesSetup';
import type { ExpenseInput, ExpenseCategory } from './expensesScenarios';

/**
 * Datasets for Expenses period x category scenarios, generated after PR #192.
 * Not covered by expensesScenarios.ts (period cut-offs without a category filter) nor
 * expensesFilterSearchScenarios.ts (category filter in the Mar period only).
 *
 * Data only: no spec consumes this file yet. Not executed; app source not read.
 * Baseline: openExpensesSeeded (Math.random stubbed to 0): every month holds the same
 * seed (SEED), so per-category expectations are identical in Jan, Feb and Mar.
 */

export type Period = 'Jan' | 'Feb' | 'Mar';
const PERIODS: Period[] = ['Jan', 'Feb', 'Mar'];
const ISO_DAY: Record<Period, string> = { Jan: '2026-01-15', Feb: '2026-02-15', Mar: '2026-03-15' };
const CATEGORIES = Object.keys(SEED.byCategory) as ExpenseCategory[];

/** Seeded rows/subtotal for each category filter in each period (no posting). */
export const SEEDED_CATEGORY_BY_PERIOD = PERIODS.flatMap((period) =>
  CATEGORIES.map((category) => ({
    id: `seed-${period.toLowerCase()}-${category.toLowerCase()}`,
    period,
    filter: category,
    expectedRows: SEED.byCategory[category].count,
    expectedTotal: SEED.byCategory[category].total,
  })),
);

/**
 * A posting dated in `postedIn` under category X must appear in that period's X view
 * (seed + 1 row, seed + amount) and be absent from the X view of every other period
 * (seed count and total unchanged).
 */
export const POSTING_ISOLATED_TO_PERIOD = PERIODS.flatMap((postedIn) =>
  (['Food', 'Housing', 'Transport'] as ExpenseCategory[]).map((category) => ({
    id: `iso-${postedIn.toLowerCase()}-${category.toLowerCase()}`,
    input: {
      description: `Iso ${postedIn} ${category}`,
      amount: '33.00',
      category,
      date: ISO_DAY[postedIn],
    } as ExpenseInput,
    postedIn,
    filter: category,
    expectedInPostedPeriod: {
      rows: SEED.byCategory[category].count + 1,
      total: SEED.byCategory[category].total + 33,
    },
    expectedInOtherPeriods: {
      periods: PERIODS.filter((p) => p !== postedIn),
      rows: SEED.byCategory[category].count,
      total: SEED.byCategory[category].total,
    },
  })),
);

/**
 * Out-of-range postings (accepted today, visible in no period) must not change any
 * period's total or any category subtotal.
 */
export const OUT_OF_RANGE_NO_RESIDUE = [
  { id: 'oor-dec-2025', date: '2025-12-31' },
  { id: 'oor-apr-2026', date: '2026-04-01' },
].flatMap((o) =>
  PERIODS.map((period) => ({
    id: `${o.id}-view-${period.toLowerCase()}`,
    input: { description: `Out of range ${o.date}`, amount: '77.00', category: 'Food', date: o.date } as ExpenseInput,
    period,
    expectedRows: SEED.transactionsPerMonth,
    expectedTotal: SEED.totalPerMonth,
    note: 'Characterization of current behaviour (see per-before-range / per-after-range); year handling unverified.',
  })),
);
