import type { Category } from '../pages/ExpensesPage';
import { SEED } from '../helpers/expensesSetup';

/**
 * Fifth round of critical-scenario datasets for Expenses (follow-up to PR #145).
 * Data only: no browser logic, no spec consumes these yet. Not compiled or executed.
 *
 * Complements tests/data/expenses.scenarios.ts, expenses.critical.scenarios.ts and
 * PR #145 (expenses.critical.accumulation-and-isolation.ts). Behaviours modelled here
 * are derived from ExpensesTab in src/App.jsx (main) and are not covered by those files:
 *  1. Sub-cent amounts: rows are formatted with Intl (2 decimals) but the footer total
 *     sums the raw floats, so displayed rows may not add up to the displayed total.
 *  2. Posted lines whose description equals a SEEDED description in another category.
 *  3. Several postings in the same millisecond: handleAdd uses `id: Date.now()` as row id
 *     (and React key), so ids collide if the clock is frozen.
 *  4. Search by day-of-month fragment over posted dates (search also matches `t.date`).
 *
 * Baseline: openExpensesSeeded (Math.random = 0). With that stub the seed is, per month,
 * all dated the 1st, one description per category (first entry of each list in App.jsx):
 *   Housing 'Rent payment' 1x1200 | Food 'Whole Foods' 2x8 | Transport 'Gas station' 2x5
 *   Entertainment 'Movie tickets' 2x10 | Health 'Pharmacy' 2x15 | Utilities 'Electric bill' 2x30
 *   Shopping 'Amazon order' 2x15 | Subscriptions 'Netflix' 2x8.
 * The form defaults to 2026-03-15 (Mar).
 *
 * `verified: false` = expectation derived from source reading / arithmetic, not observed.
 * Confirm on first run before asserting it.
 */

const round2 = (n: number) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ */
/* 1. Sub-cent amounts: row display vs footer total                    */
/* ------------------------------------------------------------------ */

export interface SubCentDisplayCase {
  title: string;
  category: Category;
  /** Posted in March, in this order. */
  amounts: string[];
  /** Text of each new row's Amount cell (rows render `-${Intl USD}`), same order as `amounts`. */
  expectedRowAmountTexts: string[];
  /** Rows under the category filter once posted. */
  expectedCategoryCount: number;
  /** Footer `Total:` text under the category filter (raw sum is formatted once, not per row). */
  expectedCategoryTotalText: string;
  verified: boolean;
}

/**
 * Each new row can display as $0.00 / $0.01 while the footer total moves by the raw sum:
 * the user sees rows that do not add up to the total. Characterises current behaviour;
 * the desired policy (reject / round on save) is unconfirmed.
 */
export const SUB_CENT_DISPLAY_CASES: SubCentDisplayCase[] = [
  {
    title: 'three 0.004 postings each show -$0.00 but lift the Food total to $16.01',
    category: 'Food',
    amounts: ['0.004', '0.004', '0.004'],
    expectedRowAmountTexts: ['-$0.00', '-$0.00', '-$0.00'],
    expectedCategoryCount: SEED.byCategory.Food.count + 3,
    expectedCategoryTotalText: '$16.01', // 16 + 0.012
    verified: false,
  },
  {
    title: 'two 0.006 postings each show -$0.01 (rows sum to $0.02) but the Food total is $16.01',
    category: 'Food',
    amounts: ['0.006', '0.006'],
    expectedRowAmountTexts: ['-$0.01', '-$0.01'],
    expectedCategoryCount: SEED.byCategory.Food.count + 2,
    expectedCategoryTotalText: '$16.01', // 16 + 0.012
    verified: false,
  },
  {
    title: 'five 0.004 postings all show -$0.00 yet the Food total rises by $0.02',
    category: 'Food',
    amounts: ['0.004', '0.004', '0.004', '0.004', '0.004'],
    expectedRowAmountTexts: ['-$0.00', '-$0.00', '-$0.00', '-$0.00', '-$0.00'],
    expectedCategoryCount: SEED.byCategory.Food.count + 5,
    expectedCategoryTotalText: '$16.02', // 16 + 0.020
    verified: false,
  },
];

/* ------------------------------------------------------------------ */
/* 2. Posted description equal to a seeded description                  */
/* ------------------------------------------------------------------ */

export interface CollisionExpectation {
  /** 'All' = no category filter. */
  filterCategory: Category | 'All';
  term: string;
  expectedRows: number;
  expectedTotal: number;
}

export interface SeedDescriptionCollisionCase {
  title: string;
  /** Posted in March; description is identical to a seeded line of another (or the same) category. */
  description: string;
  amount: string;
  category: Category;
  /** Applied one after another after posting; each entry is a fresh filter + search state. */
  expectations: CollisionExpectation[];
  verified: boolean;
}

/**
 * Search matches by description across categories, so a posted line sharing a seeded
 * description is returned together with the seeded rows unless a category filter narrows it.
 */
export const SEED_DESCRIPTION_COLLISION_CASES: SeedDescriptionCollisionCase[] = [
  {
    title: "Food line named 'Netflix' joins the two seeded Subscriptions Netflix rows",
    description: 'Netflix',
    amount: '12.00',
    category: 'Food',
    expectations: [
      { filterCategory: 'All', term: 'netflix', expectedRows: 3, expectedTotal: round2(16 + 12) },
      { filterCategory: 'Food', term: 'netflix', expectedRows: 1, expectedTotal: 12 },
      { filterCategory: 'Subscriptions', term: 'netflix', expectedRows: 2, expectedTotal: 16 },
    ],
    verified: false,
  },
  {
    title: "Utilities line named 'Gas station' is isolated from the seeded Transport Gas station rows by filter",
    description: 'Gas station',
    amount: '42.00',
    category: 'Utilities',
    expectations: [
      { filterCategory: 'All', term: 'gas station', expectedRows: 3, expectedTotal: round2(10 + 42) },
      { filterCategory: 'Transport', term: 'gas station', expectedRows: 2, expectedTotal: 10 },
      { filterCategory: 'Utilities', term: 'gas station', expectedRows: 1, expectedTotal: 42 },
    ],
    verified: false,
  },
  {
    title: "second 'Rent payment' in Housing is listed next to the seeded rent, both counted",
    description: 'Rent payment',
    amount: '1250.00',
    category: 'Housing',
    expectations: [
      { filterCategory: 'All', term: 'rent payment', expectedRows: 2, expectedTotal: round2(1200 + 1250) },
      { filterCategory: 'Housing', term: '', expectedRows: SEED.byCategory.Housing.count + 1, expectedTotal: round2(SEED.byCategory.Housing.total + 1250) },
    ],
    verified: false,
  },
];

/* ------------------------------------------------------------------ */
/* 3. Same-millisecond postings (id = Date.now())                       */
/* ------------------------------------------------------------------ */

export interface FrozenClockPostingCase {
  title: string;
  /** Value `Date.now()` must return for every call (stub with addInitScript before the app loads). */
  frozenNow: number;
  category: Category;
  postings: { description: string; amount: string }[];
  /** Food rows expected after all postings (seed count + postings). */
  expectedCategoryCount: number;
  expectedCategoryTotal: number;
  expectedLedgerCount: number;
  expectedLedgerTotal: number;
  /** Why this is risky: ids (and React keys) are identical, so rows may be dropped or duplicated. */
  note: string;
  verified: boolean;
}

export const FROZEN_CLOCK_POSTING_CASES: FrozenClockPostingCase[] = [
  (() => {
    const postings = [
      { description: 'Same-ms A', amount: '1.11' },
      { description: 'Same-ms B', amount: '2.22' },
      { description: 'Same-ms C', amount: '3.33' },
    ];
    const sum = round2(postings.reduce((acc, p) => acc + Number(p.amount), 0));
    return {
      title: 'three postings with a frozen clock all appear exactly once',
      frozenNow: 1760000000000,
      category: 'Food' as Category,
      postings,
      expectedCategoryCount: SEED.byCategory.Food.count + postings.length,
      expectedCategoryTotal: round2(SEED.byCategory.Food.total + sum),
      expectedLedgerCount: SEED.transactionsPerMonth + postings.length,
      expectedLedgerTotal: round2(SEED.totalPerMonth + sum),
      note: 'handleAdd sets id: Date.now(); equal ids give duplicate React keys. Unverified whether all three rows render once.',
      verified: false,
    };
  })(),
];

/* ------------------------------------------------------------------ */
/* 4. Search by day-of-month fragment over posted dates                 */
/* ------------------------------------------------------------------ */

export interface PostedDayFragmentCase {
  title: string;
  /** All posted in Food; descriptions contain no hyphen and no digit-dash fragments. */
  postings: { description: string; amount: string; date: string }[];
  searches: { term: string; expectedRows: number; expectedTotal: number }[];
  note: string;
  verified: boolean;
}

/**
 * Search also matches the raw date string. Seeded lines are all dated the 1st, so a
 * '-15' / '-16' fragment can only hit the posted lines. Complements whole-date and
 * month fragments modelled elsewhere; whether a day fragment is intended is unconfirmed.
 */
export const POSTED_DAY_FRAGMENT_CASES: PostedDayFragmentCase[] = [
  {
    title: 'day fragments select only the posted lines dated that day',
    postings: [
      { description: 'Day15 A', amount: '5.55', date: '2026-03-15' },
      { description: 'Day16 B', amount: '6.66', date: '2026-03-16' },
      { description: 'Day15 C', amount: '7.77', date: '2026-03-15' },
    ],
    searches: [
      { term: '-15', expectedRows: 2, expectedTotal: round2(5.55 + 7.77) },
      { term: '2026-03-16', expectedRows: 1, expectedTotal: 6.66 },
      { term: '-1', expectedRows: 3, expectedTotal: round2(5.55 + 6.66 + 7.77) },
    ],
    note: 'Assumes seeded lines are dated 2026-03-01 (Math.random = 0) so none contains "-1" or "-15".',
    verified: false,
  },
];
