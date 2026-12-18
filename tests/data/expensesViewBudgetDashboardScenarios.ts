import { BASELINE, ExpenseCategory, ExpenseInput } from './expensesScenarios';

/**
 * Additional Expenses datasets generated after PR #107. Data only: no spec
 * consumes this file yet. Complements expensesScenarios.ts,
 * expensesFilterScenarios.ts and expensesSortReconcileScenarios.ts.
 *
 * Seeded figures assume tests/helpers/expensesSetup.ts (Math.random stubbed to 0):
 * 15 lines / $1,382.00 per month, all dated the 1st, monthly income $6,500.
 * Expected values are derived from src/App.jsx (ExpensesTab, BudgetsTab,
 * DashboardTab) by reading, not by execution. Not executed or type-checked.
 *
 * Why these three groups: no existing spec or dataset posts while a filter or
 * search is active, asserts the Budgets colour thresholds or the sub-cent
 * "over" rounding case, or checks the Charts "vs last month" / Net Savings
 * sub-labels (reconciliation spec only checks the KPI values).
 */

const MONTHLY_INCOME = 6500;

/* ------------------------------------------------------------------ */
/* 1. Posting while a category filter / search is active               */
/* ------------------------------------------------------------------ */

export interface ActiveViewPostingScenario {
  id: string;
  purpose: string;
  /** View state applied BEFORE the posting (filter and search stay applied after Save). */
  view: { category: ExpenseCategory | 'All'; search: string };
  posting: ExpenseInput;
  /** Whether the new line must be visible in the still-filtered view. */
  visibleAfterPosting: boolean;
  expectedRows: number;
  expectedTotal: number;
  note?: string;
}

export const ACTIVE_VIEW_POSTING_SCENARIOS: ActiveViewPostingScenario[] = [
  {
    id: 'av-food-filter-post-food',
    purpose: 'a Food posting appears under the Food filter and moves the filtered total',
    view: { category: 'Food', search: '' },
    posting: { description: 'Team lunch', amount: '25', category: 'Food' },
    visibleAfterPosting: true,
    expectedRows: BASELINE.seededByCategory.Food === 16 ? 3 : 0,
    expectedTotal: BASELINE.seededByCategory.Food + 25,
  },
  {
    id: 'av-food-filter-post-housing',
    purpose: 'a Housing posting is booked but hidden under the Food filter; filtered count/total unchanged',
    view: { category: 'Food', search: '' },
    posting: { description: 'Repair deposit', amount: '500', category: 'Housing' },
    visibleAfterPosting: false,
    expectedRows: 2,
    expectedTotal: BASELINE.seededByCategory.Food,
    note: 'After clearing the filter (All Categories) the ledger must show 16 lines / $1,882.00.',
  },
  {
    id: 'av-search-rent-post-match',
    purpose: 'a posting whose description matches the active search is listed with the seeded match',
    view: { category: 'All', search: 'rent' },
    posting: { description: 'Rent adjustment', amount: '40', category: 'Housing' },
    visibleAfterPosting: true,
    expectedRows: 2,
    expectedTotal: BASELINE.seededByCategory.Housing + 40,
  },
  {
    id: 'av-search-no-hit-post-nonmatch',
    purpose: 'a non-matching posting keeps the empty state and the $0.00 total',
    view: { category: 'All', search: 'zzz-no-such-vendor' },
    posting: { description: 'Plain posting', amount: '10' },
    visibleAfterPosting: false,
    expectedRows: 0,
    expectedTotal: 0,
  },
  {
    id: 'av-date-search-default-date',
    purpose: 'search by date fragment 03-15 matches only a posting made with the form default date (seeded lines are dated the 1st)',
    view: { category: 'All', search: '03-15' },
    posting: { description: 'Mid-month posting', amount: '25' },
    visibleAfterPosting: true,
    expectedRows: 1,
    expectedTotal: 25,
    note: 'Relies on the form defaulting to 2026-03-15 for March (asserted in expenses.add.spec.ts).',
  },
];

/* ------------------------------------------------------------------ */
/* 2. Budgets tone thresholds and rounding                              */
/* ------------------------------------------------------------------ */

export type Tone = 'emerald' | 'amber' | 'red';

export interface BudgetToneScenario {
  id: string;
  purpose: string;
  category: 'Entertainment';
  posting: ExpenseInput & { category: 'Entertainment' };
  expectedSpent: number;
  expectedBudget: number;
  /** Text shown by Math-free formatting: b.pct.toFixed(0) + '%'. */
  expectedPercentText: string;
  /** Tone of the percentage text: >100 red, >90 amber, else emerald (BudgetsTab). */
  expectedPercentTone: Tone;
  /** Tone of the progress bar: >100 red, >90 amber/red gradient, >70 amber, else emerald. */
  expectedBarTone: Tone | 'amber-red-gradient';
  /** Right-hand label: "$X left" or "$X over". */
  expectedRemainingText: string;
  note?: string;
}

const ENT_SEEDED = BASELINE.seededByCategory.Entertainment; // 20
const ENT_BUDGET = BASELINE.budgets.Entertainment; // 200

function tone(
  id: string,
  purpose: string,
  add: number,
  expectedPercentText: string,
  expectedPercentTone: Tone,
  expectedBarTone: BudgetToneScenario['expectedBarTone'],
  expectedRemainingText: string,
  note?: string,
): BudgetToneScenario {
  return {
    id,
    purpose,
    category: 'Entertainment',
    posting: { description: `Entertainment ${id}`, amount: add.toFixed(2), category: 'Entertainment' },
    expectedSpent: ENT_SEEDED + add,
    expectedBudget: ENT_BUDGET,
    expectedPercentText,
    expectedPercentTone,
    expectedBarTone,
    expectedRemainingText,
    note,
  };
}

/** Entertainment (seeded $20.00 of $200.00): move spend across each colour threshold. */
export const BUDGET_TONE_SCENARIOS: BudgetToneScenario[] = [
  tone('tone-70-exact', 'exactly 70%: not above the amber-bar threshold', 120, '70%', 'emerald', 'emerald', '$60.00 left',
    'Exact-boundary float arithmetic (spent/budget*100) is unverified; if 70% renders as 70.00000000000001 the bar becomes amber.'),
  tone('tone-71', '71%: first value above the amber-bar threshold', 122, '71%', 'emerald', 'amber', '$58.00 left'),
  tone('tone-90-exact', 'exactly 90%: not above the amber-text threshold', 160, '90%', 'emerald', 'emerald', '$20.00 left',
    'Bar tone at exactly 90% is amber (pct > 70 and not > 90) if the boundary is exact; float behaviour unverified.'),
  tone('tone-91', '91%: first value above the amber-text threshold', 162, '91%', 'amber', 'amber-red-gradient', '$18.00 left'),
  tone('tone-100-exact', 'exactly 100%: at budget, not over', 180, '100%', 'amber', 'amber-red-gradient', '$0.00 left'),
  tone('tone-over-one-cent', 'one cent over: label says over and tone is red although the percentage still rounds to 100%', 180.01, '100%', 'red', 'red', '$0.01 over',
    'Characterization of rounding: pct is 100.005 so toFixed(0) shows 100%.'),
];

/* ------------------------------------------------------------------ */
/* 3. Dashboard (Charts) month-over-month and budget alerts             */
/* ------------------------------------------------------------------ */

export interface MonthOverMonthScenario {
  id: string;
  purpose: string;
  posting: ExpenseInput & { date: string };
  /** Month the Charts tab is viewed in (March has February as its previous month). */
  viewedMonth: 'Mar';
  expectedTotalSpent: number;
  /** "Total Spent" sub-label: arrow + one decimal + "% vs last month". */
  expectedSpentSub: string;
  expectedNetSavings: number;
  /** "Net Savings" sub-label: arrow + absolute difference vs previous month. */
  expectedNetSavingsSub: string;
}

/** Previous-month comparison on Charts after postings in March or February. */
export const MONTH_OVER_MONTH_SCENARIOS: MonthOverMonthScenario[] = [
  {
    id: 'mom-mar-up',
    purpose: 'a March posting raises spend against February (arrow up, savings arrow down)',
    posting: { description: 'March extra', amount: '100', date: '2026-03-20' },
    viewedMonth: 'Mar',
    expectedTotalSpent: BASELINE.total + 100,
    expectedSpentSub: '↑ 7.2% vs last month', // 100 / 1382 * 100 = 7.236
    expectedNetSavings: MONTHLY_INCOME - (BASELINE.total + 100),
    expectedNetSavingsSub: '↓ $100.00',
  },
  {
    id: 'mom-feb-down',
    purpose: 'a February posting makes March look cheaper than February (arrow down, savings arrow up)',
    posting: { description: 'Feb extra', amount: '100', date: '2026-02-20' },
    viewedMonth: 'Mar',
    expectedTotalSpent: BASELINE.total,
    expectedSpentSub: '↓ 6.7% vs last month', // -100 / 1482 * 100 = -6.748
    expectedNetSavings: MONTHLY_INCOME - BASELINE.total,
    expectedNetSavingsSub: '↑ $100.00',
  },
  {
    id: 'mom-feb-double',
    purpose: 'February spend doubled: March is exactly 50.0% lower',
    posting: { description: 'Feb doubling', amount: String(BASELINE.total), date: '2026-02-10' },
    viewedMonth: 'Mar',
    expectedTotalSpent: BASELINE.total,
    expectedSpentSub: '↓ 50.0% vs last month', // (1382 - 2764) / 2764 * 100
    expectedNetSavings: MONTHLY_INCOME - BASELINE.total,
    expectedNetSavingsSub: '↑ $1,382.00',
  },
];

export interface BudgetAlertScenario {
  id: string;
  purpose: string;
  postings: Array<ExpenseInput & { category: ExpenseCategory }>;
  /** Budget Alerts card on Charts: only categories above 50%, highest first, at most 4. Text "$spent / $budget". */
  expectedAlerts: Array<{ category: ExpenseCategory; text: string }>;
  /** Categories above 50% that must NOT be listed because of the 4-item cap. */
  expectedCutOff: ExpenseCategory[];
}

/**
 * Seeded March: only Housing (60%) is above 50%. Postings push five more
 * categories above 50%: percentages are all distinct (no ties):
 * Entertainment 65%, Housing 60%, Shopping 57.5%, Transport 53.3%,
 * Food 52.7%, Utilities 52.5%.
 */
export const BUDGET_ALERT_SCENARIOS: BudgetAlertScenario[] = [
  {
    id: 'alert-one-category',
    purpose: 'a posting that lifts Entertainment above 50% adds it to the alerts, ahead of Housing',
    postings: [{ description: 'Alert Entertainment', amount: '110', category: 'Entertainment' }],
    expectedAlerts: [
      { category: 'Entertainment', text: '$130.00 / $200.00' },
      { category: 'Housing', text: '$1,200.00 / $2,000.00' },
    ],
    expectedCutOff: [],
  },
  {
    id: 'alert-cap-of-four',
    purpose: 'six categories above 50%: only the top four by percentage are listed',
    postings: [
      { description: 'Alert Entertainment', amount: '110', category: 'Entertainment' },
      { description: 'Alert Shopping', amount: '200', category: 'Shopping' },
      { description: 'Alert Transport', amount: '150', category: 'Transport' },
      { description: 'Alert Food', amount: '300', category: 'Food' },
      { description: 'Alert Utilities', amount: '150', category: 'Utilities' },
    ],
    expectedAlerts: [
      { category: 'Entertainment', text: '$130.00 / $200.00' },
      { category: 'Housing', text: '$1,200.00 / $2,000.00' },
      { category: 'Shopping', text: '$230.00 / $400.00' },
      { category: 'Transport', text: '$160.00 / $300.00' },
    ],
    expectedCutOff: ['Food', 'Utilities'],
  },
];
