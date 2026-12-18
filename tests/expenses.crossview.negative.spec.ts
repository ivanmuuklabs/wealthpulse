import { test, expect } from '@playwright/test';
import { PageFactory } from './pages/PageFactory';
import {
  FILTER_SEED,
  LITERAL_SEARCH_SCENARIOS,
  EMPTY_DATE_SCENARIOS,
  SESSION_RESET_SCENARIO,
} from './data/expensesCrossViewScenarios';

// Seeded rows are random: only unique "QA-" rows are asserted on.
// Each test gets a fresh page (in-memory app state), so tests are isolated.
test.beforeEach(async ({ page }) => {
  const factory = new PageFactory(page);
  const loginPage = factory.login();
  await loginPage.goto();
  await loginPage.loginAsDemo();
  await factory.expenses().navigate();
});

/** Adds the three uniquely-tagged FILTER_SEED rows. */
async function addFilterSeed(page: import('@playwright/test').Page) {
  const expenses = new PageFactory(page).expenses();
  for (const row of FILTER_SEED) {
    await expenses.addExpense({
      description: row.description,
      amount: row.amount,
      category: row.category as any,
      date: row.date,
    });
    await expect(expenses.rowByDescription(row.description)).toBeVisible();
  }
}

// Literal search: regex / wildcard characters are plain text, so they match nothing.
for (const id of ['lit-regex-wildcard', 'lit-regex-class', 'lit-percent-sql']) {
  const scenario = LITERAL_SEARCH_SCENARIOS.find(s => s.id === id)!;

  // Negative 1-3 — would fail if search started interpreting regex / SQL wildcards
  test(`search "${scenario.query}" is treated literally and matches nothing (${id})`, async ({ page }) => {
    const expenses = new PageFactory(page).expenses();
    await addFilterSeed(page);

    await expenses.searchInput.fill(scenario.query);

    await expect(expenses.emptyState).toBeVisible();
    await expect(expenses.rows).toHaveCount(scenario.exactCount!);
    for (const description of scenario.expectHidden) {
      await expect(expenses.rowByDescription(description)).toHaveCount(0);
    }
  });
}

// Negative 4 — characterization: an empty date is accepted but the row is visible in no month.
// Would fail if the app starts rejecting the empty date (row never added) or defaulting it into a month.
test('expense saved with a cleared date is not visible in any month', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();
  const scenario = EMPTY_DATE_SCENARIOS.find(s => s.id === 'date-cleared-before-save')!;

  await expenses.openForm();
  await expenses.dateInput.fill(scenario.input.date);
  await expenses.descriptionInput.fill(scenario.input.description);
  await expenses.amountInput.fill(scenario.input.amount);
  await expenses.saveButton.click();

  // Form closes (save accepted), yet the row appears in none of the months
  await expect(expenses.descriptionInput).not.toBeVisible();
  for (const month of ['Jan', 'Feb', 'Mar'] as const) {
    await expenses.selectMonth(month);
    await expect(expenses.rowByDescription(scenario.input.description)).toHaveCount(0);
  }
});

// Negative 5 — characterization: signing out discards rows added during the session.
// Would fail if added expenses started persisting across sign-out / sign-in.
test('expense added before sign out is gone after signing in again', async ({ page }) => {
  const factory = new PageFactory(page);
  const expenses = factory.expenses();
  const { add } = SESSION_RESET_SCENARIO;

  await expenses.addExpense({
    description: add.description,
    amount: add.amount,
    category: add.category as any,
    date: add.date,
  });
  await expect(expenses.rowByDescription(add.description)).toBeVisible();

  await page.getByRole('button', { name: /sign out/i }).click();
  await expect(factory.login().signInButton).toBeVisible();

  await factory.login().loginAsDemo();
  await expenses.navigate();

  await expect(expenses.rowByDescription(add.description)).toHaveCount(0);
  await expenses.searchInput.fill(add.description);
  await expect(expenses.emptyState).toBeVisible();
});
