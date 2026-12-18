import type { ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Expenses datasets added after PR #175. Data only: no spec consumes this file.
 * NOT executed or type-checked. Expectations are derived from reading `ExpensesTab`
 * and `fmt` in src/App.jsx (main):
 *  - each row renders its amount as `-{fmt(t.amount)}` (a literal "-" before the
 *    formatted number), so a NEGATIVE amount renders with two minus signs;
 *  - `handleAdd` only guards `!fDesc || !fAmt`; the string "0" and "-50" are truthy,
 *    so they post (the INVALID_INPUT_SCENARIOS in expensesScenarios.ts record that
 *    they post, but not what the ledger then shows);
 *  - the footer total is `fmt(sum of unrounded amounts)`, while each row shows its
 *    own amount rounded to cents, so displayed rows can disagree with the total;
 *  - search = case-insensitive substring on description OR category OR date text.
 *
 * Seed (tests/helpers/expensesSetup.ts, Math.random stubbed to 0): every month holds
 * 15 rows / $1,382.00 and EVERY seeded row is dated the 1st (e.g. 2026-03-01).
 * All scenarios below are posted and viewed in March (default form date 2026-03-15).
 *
 * Gap rationale (checked against expensesScenarios.ts, expensesFilterPeriodPostingScenarios.ts
 * and expensesDateAndCrossFieldScenarios.ts; the many other open expenses dataset PRs were
 * NOT all read, so overlap with them is not excluded):
 *  - existing datasets say negative/zero/sub-cent amounts post, but none states the
 *    rendered row text, the footer total text, or the sort position;
 *  - existing date-fragment searches use month-day pairs that no seed row has; none
 *    uses a day fragment that the seed rows DO share ("-01").
 */

const SEED_MARCH = { rows: 15, total: 1382 } as const;

/* ---------- A. Non-positive and sub-cent amounts: what the ledger shows ---------- */

export interface AmountDisplayScenario {
  id: string;
  purpose: string;
  /** Lines posted in March through the form (default date 2026-03-15). */
  inputs: (ExpenseInput & { category: ExpenseCategory })[];
  /** Text of the Amount cell of each posted row, in posting order. */
  expectedRowAmountText: string[];
  /** Whole March ledger after posting (no search, All categories). */
  expectedRows: number;
  expectedTotalText: string;
  /** Search that isolates the posted rows, and the footer total it must show. */
  isolateSearch: string;
  expectedIsolatedTotalText: string;
  /** Description of the first / last row after clicking Amount once (desc). Absent = not asserted. */
  lastRowOnAmountDesc?: string;
  note: string;
}

export const AMOUNT_DISPLAY_SCENARIOS: AmountDisplayScenario[] = [
  {
    id: 'amtdisp-negative-double-minus',
    purpose: 'a negative amount posts, lowers the total and renders with a doubled minus sign',
    inputs: [{ description: 'Negative probe', amount: '-50', category: 'Shopping' }],
    expectedRowAmountText: ['--$50.00'],
    expectedRows: SEED_MARCH.rows + 1,
    expectedTotalText: '$1,332.00',
    isolateSearch: 'negative probe',
    expectedIsolatedTotalText: '-$50.00',
    lastRowOnAmountDesc: 'Negative probe',
    note: 'Characterization of current behaviour. Desired policy is probably reject (unconfirmed); the doubled minus is the "-" literal plus fmt(-50) = "-$50.00".',
  },
  {
    id: 'amtdisp-zero-row',
    purpose: 'a zero amount posts as a row and leaves the total unchanged',
    inputs: [{ description: 'Zero probe', amount: '0', category: 'Food' }],
    expectedRowAmountText: ['-$0.00'],
    expectedRows: SEED_MARCH.rows + 1,
    expectedTotalText: '$1,382.00',
    isolateSearch: 'zero probe',
    expectedIsolatedTotalText: '$0.00',
    note: 'Characterization (policy unconfirmed). The row count changes but the total does not.',
  },
  {
    id: 'amtdisp-subcent-triple-total-drift',
    purpose: 'three 0.004 postings each render as $0.00 yet move the total by one cent',
    inputs: [
      { description: 'Sub-cent A', amount: '0.004', category: 'Utilities' },
      { description: 'Sub-cent B', amount: '0.004', category: 'Utilities' },
      { description: 'Sub-cent C', amount: '0.004', category: 'Utilities' },
    ],
    expectedRowAmountText: ['-$0.00', '-$0.00', '-$0.00'],
    expectedRows: SEED_MARCH.rows + 3,
    expectedTotalText: '$1,382.01',
    isolateSearch: 'sub-cent',
    expectedIsolatedTotalText: '$0.01',
    note: 'Total is 1382.012 unrounded, shown as $1,382.01, while the three visible rows each show $0.00. Characterization of unrounded storage (parseFloat); desired rounding policy unconfirmed. Complements amt-three-decimals (10.005) in expensesScenarios.ts, which has no expected text.',
  },
];

/* ---------- B. Searching a day fragment that seed rows share ---------- */

export interface DayFragmentScenario {
  id: string;
  purpose: string;
  /** Lines posted in March with an explicit date (empty = seed only). */
  inputs: (ExpenseInput & { category: ExpenseCategory; date: string })[];
  searchTerm: string;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

export const DAY_FRAGMENT_SCENARIOS: DayFragmentScenario[] = [
  {
    id: 'dayfrag-01-matches-every-seed-row',
    purpose: '"-01" matches the date text of all 15 seeded rows (dated the 1st), whatever their description/category',
    inputs: [],
    searchTerm: '-01',
    expectedRows: SEED_MARCH.rows,
    expectedTotal: SEED_MARCH.total,
    note: 'Run in March only: in a January view the month text "-01-" would also match every January-dated posting.',
  },
  {
    id: 'dayfrag-10-finds-only-posted-row',
    purpose: '"-10" matches a line dated 2026-03-10 and no seeded row',
    inputs: [{ description: 'Mid-month fee', amount: '20.00', category: 'Health', date: '2026-03-10' }],
    searchTerm: '-10',
    expectedRows: 1,
    expectedTotal: 20,
  },
  {
    id: 'dayfrag-03-01-seed-plus-same-day-posting',
    purpose: 'a posting dated the same day as the seed (2026-03-01) joins all 15 seed rows under "03-01"',
    inputs: [{ description: 'First of month', amount: '12.00', category: 'Food', date: '2026-03-01' }],
    searchTerm: '03-01',
    expectedRows: SEED_MARCH.rows + 1,
    expectedTotal: SEED_MARCH.total + 12,
  },
];
