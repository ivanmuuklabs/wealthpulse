import { test, expect } from '@playwright/test';
import { PageFactory } from './pages/PageFactory';
import {
  REJECTED_SAVE_SCENARIOS,
  DEFAULT_DATE_SCENARIOS,
  SEARCH_FIELD_SCOPE_SCENARIOS,
} from './data/expensesFormSessionScenarios';

// Seeded rows are random: only unique "QA-" rows are asserted on.
// Each test gets a fresh page (in-memory app state), so tests are isolated.
test.beforeEach(async ({ page }) => {
  const factory = new PageFactory(page);
  const loginPage = factory.login();
  await loginPage.goto();
  await loginPage.loginAsDemo();
  await factory.expenses().navigate();
});

// Negative 1 — empty description is rejected: form stays open, amount kept, no row added
test('saving with an empty description is rejected and keeps the form open', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();
  const scenario = REJECTED_SAVE_SCENARIOS.find(s => s.id === 'rej-empty-desc-keeps-amount')!;

  const rowsBefore = await expenses.rows.count();
  await expenses.openForm();
  await expenses.descriptionInput.fill(scenario.input.description);
  await expenses.amountInput.fill(scenario.input.amount);
  await expenses.saveButton.click();

  // Form still open with the typed amount, and the ledger is unchanged
  await expect(expenses.descriptionInput).toBeVisible();
  await expect(expenses.amountInput).toHaveValue(scenario.input.amount);
  await expect(expenses.rows).toHaveCount(rowsBefore);
});

// Negative 2 — empty amount is rejected: form stays open, description kept, no row added
test('saving with an empty amount is rejected and keeps the typed description', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();
  const scenario = REJECTED_SAVE_SCENARIOS.find(s => s.id === 'rej-empty-amount-keeps-desc')!;

  const rowsBefore = await expenses.rows.count();
  await expenses.openForm();
  await expenses.descriptionInput.fill(scenario.input.description);
  await expenses.amountInput.fill(scenario.input.amount);
  await expenses.saveButton.click();

  await expect(expenses.descriptionInput).toHaveValue(scenario.input.description);
  await expect(expenses.rows).toHaveCount(rowsBefore);
  await expect(expenses.rowByDescription(scenario.input.description)).toHaveCount(0);
});

// Negative 3 — amount text is not searchable
test('searching by an amount value finds nothing', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();
  const scenario = SEARCH_FIELD_SCOPE_SCENARIOS.find(s => s.id === 'srch-amount-not-searchable')!;

  // Add a known row whose amount equals the query, so a match could only come from amount text
  await expenses.addExpense({ description: 'QA-AmtSearch', amount: scenario.query });
  await expect(expenses.rowByDescription('QA-AmtSearch')).toBeVisible();

  await expenses.searchInput.fill(scenario.query);

  await expect(expenses.emptyState).toBeVisible();
  await expect(expenses.rowByDescription('QA-AmtSearch')).toHaveCount(0);
});

// Negative 4 — currency-formatted text ("$10.00") is not searchable
test('searching by currency-formatted text finds nothing', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();
  const scenario = SEARCH_FIELD_SCOPE_SCENARIOS.find(s => s.id === 'srch-dollar-sign')!;

  await expenses.addExpense({ description: 'QA-DollarSearch', amount: '10' });
  await expect(expenses.rowByDescription('QA-DollarSearch')).toBeVisible();

  await expenses.searchInput.fill(scenario.query);

  await expect(expenses.emptyState).toBeVisible();
  await expect(expenses.rowByDescription('QA-DollarSearch')).toHaveCount(0);
});

// Negative 5 — characterization: month switched after mount does not move the form default date,
// so the new row is NOT visible in the month currently shown (desired policy unconfirmed).
test('row added after switching month is not shown in the visible month (stale default date)', async ({ page }) => {
  const expenses = new PageFactory(page).expenses();
  const scenario = DEFAULT_DATE_SCENARIOS.find(s => s.id === 'date-default-stale-after-switch')!;

  // Tab was mounted with March selected (app default); now switch to Feb while mounted
  await expenses.selectMonth('Feb');
  await expenses.openForm();
  await expect(expenses.dateInput).toHaveValue(scenario.expectedDefaultDate);

  await expenses.addExpense(scenario.add);

  // Visible month is Feb: the row dated in March must not appear
  await expect(expenses.rowByDescription(scenario.add.description)).toHaveCount(0);

  // It shows up once March is selected
  await expenses.selectMonth('Mar');
  await expect(expenses.rowByDescription(scenario.add.description)).toBeVisible();
});
