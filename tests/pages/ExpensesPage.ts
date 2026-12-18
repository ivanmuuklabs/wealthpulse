import { Page, Locator, expect } from '@playwright/test';

/** Chart of accounts exposed by the app (same order as the category <select>). */
export const CATEGORIES = [
  'Housing',
  'Food',
  'Transport',
  'Entertainment',
  'Health',
  'Utilities',
  'Shopping',
  'Subscriptions',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type Month = 'Jan' | 'Feb' | 'Mar';

/** Formats a number the way the app does (en-US, USD). */
export const usd = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

/** Extracts the absolute numeric value from text such as "-$1,200.00" or "Total: $1,382.00". */
export const parseMoney = (text: string | null) =>
  parseFloat((text ?? '0').replace(/[^0-9.]/g, ''));

export interface NewExpense {
  description: string;
  amount: string;
  category?: Category;
  /** ISO date (YYYY-MM-DD). Defaults to the form's own default (15th of the month). */
  date?: string;
}

export class ExpensesPage {
  readonly heading: Locator;
  readonly addExpenseButton: Locator;
  readonly dateInput: Locator;
  readonly descriptionInput: Locator;
  readonly amountInput: Locator;
  readonly formCategorySelect: Locator;
  readonly saveButton: Locator;
  readonly searchInput: Locator;
  readonly categoryFilter: Locator;
  readonly rows: Locator;
  readonly dateCells: Locator;
  readonly categoryCells: Locator;
  readonly amountCells: Locator;
  readonly emptyState: Locator;
  readonly transactionCount: Locator;
  readonly total: Locator;

  constructor(private page: Page) {
    // exact + case-sensitive: the top bar <h1> renders the lowercase tab id ("expenses")
    this.heading = page.getByRole('heading', { name: 'Expenses', exact: true });
    this.addExpenseButton = page.getByRole('button', { name: 'Add Expense' });

    // "New Expense" form
    this.dateInput = page.locator('input[type="date"]');
    this.descriptionInput = page.getByPlaceholder('Description');
    this.amountInput = page.getByPlaceholder('Amount');
    this.saveButton = page.getByRole('button', { name: 'Save', exact: true });

    // Two <select>s can be on screen: the filter has an "All" option, the form one does not
    const allOption = page.locator('option[value="All"]');
    this.categoryFilter = page.locator('select').filter({ has: allOption });
    this.formCategorySelect = page.locator('select').filter({ hasNot: allOption });

    this.searchInput = page.getByPlaceholder('Search transactions…');

    // Ledger table
    this.rows = page.locator('tbody tr').filter({ hasNotText: 'No transactions found' });
    this.dateCells = this.rows.locator('td:nth-child(1)');
    this.categoryCells = this.rows.locator('td:nth-child(3)');
    this.amountCells = this.rows.locator('td:nth-child(4)');
    this.emptyState = page.getByText('No transactions found');
    this.transactionCount = page.getByText(/^\d+ transactions?$/);
    this.total = page.getByText(/^Total:/);
  }

  async navigate() {
    await this.page.getByRole('button', { name: 'Expenses', exact: true }).click();
    await expect(this.heading).toBeVisible();
  }

  async selectMonth(month: Month) {
    await this.page.getByRole('button', { name: month, exact: true }).click();
  }

  async openForm() {
    if (!(await this.descriptionInput.isVisible())) {
      await this.addExpenseButton.click();
    }
    await expect(this.descriptionInput).toBeVisible();
  }

  /** Opens the form (if needed), fills it and presses Save. */
  async addExpense(e: NewExpense) {
    await this.openForm();
    if (e.date) await this.dateInput.fill(e.date);
    await this.descriptionInput.fill(e.description);
    await this.amountInput.fill(e.amount);
    if (e.category) await this.formCategorySelect.selectOption(e.category);
    await this.saveButton.click();
  }

  rowByDescription(description: string): Locator {
    return this.rows.filter({
      has: this.page.getByRole('cell', { name: description, exact: true }),
    });
  }

  async sortBy(column: 'Date' | 'Category' | 'Amount') {
    await this.page.getByRole('columnheader', { name: column }).click();
  }

  /** Numeric amounts (absolute values) of every visible row, in display order. */
  async visibleAmounts(): Promise<number[]> {
    return (await this.amountCells.allTextContents()).map(parseMoney);
  }

  /** Footer total as a number. */
  async totalValue(): Promise<number> {
    return parseMoney(await this.total.textContent());
  }
}
