import { Page, Locator } from '@playwright/test';
import { PageFactory } from '../pages/PageFactory';

/**
 * Logs in as the demo user with deterministic seed data and opens Expenses.
 *
 * The app seeds its ledger with Math.random(). Stubbing it to 0 (before any app
 * script runs) makes every month hold the same 15 transactions, all dated the 1st,
 * each at the low end of its category range:
 *   Housing 1 x 1,200 | Food 2 x 8 | Transport 2 x 5 | Entertainment 2 x 10
 *   Health 2 x 15 | Utilities 2 x 30 | Shopping 2 x 15 | Subscriptions 2 x 8
 *   => 15 transactions, $1,382.00 per month.
 */
export async function openExpensesSeeded(page: Page) {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  const factory = new PageFactory(page);
  await factory.login().goto();
  await factory.login().loginAsDemo();
  const expenses = factory.expenses();
  await expenses.navigate();
  return { factory, expenses };
}

export type Tab = 'Charts' | 'Expenses' | 'Budgets';

/** Navigates through the sidebar like a user. */
export async function goToTab(page: Page, tab: Tab) {
  await page.getByRole('button', { name: tab, exact: true }).click();
}

/** Value line of a StatCard (label, value, sub-label are three <p> in one container). */
export function kpiValue(page: Page, label: string): Locator {
  return page.getByText(label, { exact: true }).locator('xpath=..').locator('p').nth(1);
}

/** Budget card of a category on the Budgets tab. */
export function budgetCard(page: Page, category: string): Locator {
  return page.locator('div.rounded-2xl').filter({ hasText: category });
}

/** Seeded figures (see openExpensesSeeded). */
export const SEED = {
  transactionsPerMonth: 15,
  totalPerMonth: 1382,
  monthlyIncome: 6500,
  byCategory: {
    Housing: { count: 1, total: 1200 },
    Food: { count: 2, total: 16 },
    Transport: { count: 2, total: 10 },
    Entertainment: { count: 2, total: 20 },
    Health: { count: 2, total: 30 },
    Utilities: { count: 2, total: 60 },
    Shopping: { count: 2, total: 30 },
    Subscriptions: { count: 2, total: 16 },
  },
} as const;
