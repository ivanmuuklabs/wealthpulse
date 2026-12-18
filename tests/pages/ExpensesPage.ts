import { Page, Locator } from '@playwright/test';

export class ExpensesPage {
  readonly searchInput: Locator;
  readonly addExpenseButton: Locator;
  readonly descriptionInput: Locator;
  readonly amountInput: Locator;
  readonly saveButton: Locator;
  readonly emptyState: Locator;
  readonly transactionCount: Locator;
  readonly totalLabel: Locator;

  constructor(private page: Page) {
    this.searchInput = page.getByPlaceholder('Search transactions…');
    this.addExpenseButton = page.getByRole('button', { name: 'Add Expense' });
    this.descriptionInput = page.getByPlaceholder('Description');
    this.amountInput = page.getByPlaceholder('Amount');
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.emptyState = page.getByText('No transactions found');
    // Footer label: "N transactions" / "1 transaction"
    this.transactionCount = page.getByText(/^\d+ transactions?$/);
    this.totalLabel = page.getByText(/^Total:/);
  }

  async navigate() {
    await this.page.getByRole('button', { name: 'Expenses', exact: true }).click();
  }

  async search(term: string) {
    await this.searchInput.fill(term);
  }

  async openForm() {
    await this.addExpenseButton.click();
  }

  async submitExpense(description: string, amount: string) {
    await this.descriptionInput.fill(description);
    await this.amountInput.fill(amount);
    await this.saveButton.click();
  }
}
