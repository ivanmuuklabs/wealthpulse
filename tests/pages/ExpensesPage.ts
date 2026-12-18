import { Page, Locator } from '@playwright/test';

export class ExpensesPage {
  readonly heading: Locator;
  readonly addExpenseButton: Locator;
  readonly descriptionInput: Locator;
  readonly amountInput: Locator;
  readonly saveButton: Locator;
  readonly searchInput: Locator;
  readonly categoryFilter: Locator;
  readonly rows: Locator;
  readonly emptyState: Locator;
  readonly countLabel: Locator;
  readonly totalLabel: Locator;

  constructor(private page: Page) {
    this.heading = page.getByRole('heading', { name: 'Expenses' });
    this.addExpenseButton = page.getByRole('button', { name: 'Add Expense' });
    this.descriptionInput = page.getByPlaceholder('Description');
    this.amountInput = page.getByPlaceholder('Amount');
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.searchInput = page.getByPlaceholder('Search transactions…');
    this.categoryFilter = page.getByRole('combobox').filter({ hasText: 'All Categories' });
    // Data rows only (the empty state is also a <tr>, so exclude it by text where needed)
    this.rows = page.locator('tbody tr');
    this.emptyState = page.getByText('No transactions found');
    this.countLabel = page.getByText(/^\d+ transactions?$/);
    this.totalLabel = page.getByText(/^Total:/);
  }

  /** Navigate like a user: sidebar "Expenses" button (used by sidebar.navigation.spec.ts). */
  async navigate() {
    await this.page.getByRole('button', { name: 'Expenses' }).click();
  }

  async openForm() {
    await this.addExpenseButton.click();
  }

  async search(term: string) {
    await this.searchInput.fill(term);
  }

  async filterByCategory(category: string) {
    await this.categoryFilter.selectOption(category);
  }
}
