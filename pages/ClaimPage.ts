import { Page, Locator, expect } from '@playwright/test';

export class ClaimPage {
  readonly page: Page;
  readonly claimMenu: Locator;
  readonly submitClaimTab: Locator;
  readonly employeeClaimsTab: Locator;
  readonly createButton: Locator;
  readonly addExpenseButton: Locator;
  readonly saveButton: Locator;
  readonly submitButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.claimMenu = page.getByRole('link', { name: 'Claim' });
    this.submitClaimTab = page.getByRole('link', { name: 'Submit Claim' });
    this.employeeClaimsTab = page.getByRole('link', { name: 'Employee Claims' });
    this.createButton = page.getByRole('button', { name: 'Create' });
    // El primer botón "Add" corresponde a la sección de Expenses
    this.addExpenseButton = page.locator('button:has-text("Add")').first();
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.submitButton = page.getByRole('button', { name: 'Submit' });
  }

  // Calcula la fecha dinámica restando días a la fecha actual
  getFormattedDate(daysAgo: number): string {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  // Selecciona opciones en los dropdowns custom de OrangeHRM (Vue.js)
  async selectDropdownOption(labelText: string, optionText: string) {
    const dropdown = this.page
      .locator('.oxd-input-group', { has: this.page.locator(`label:has-text("${labelText}")`) })
      .locator('.oxd-select-text');
    await dropdown.click();
    await this.page.waitForTimeout(500);
    await this.page.getByRole('option', { name: optionText }).click();
  }

  // Llena un input de texto ubicado debajo de un label específico (dentro del modal o formulario)
  async fillInputByLabel(labelText: string, value: string) {
    const input = this.page
      .locator('.oxd-input-group', { has: this.page.locator(`label:has-text("${labelText}")`) })
      .locator('input');
    await input.fill(value);
  }

  async navigateToSubmitClaim() {
    await this.claimMenu.click();
    await this.submitClaimTab.click();
  }

  async createClaimRequest(event: string, currency: string, remarks: string) {
    await this.selectDropdownOption('Event', event);
    await this.page.waitForTimeout(800);
    await this.selectDropdownOption('Currency', currency);
    await this.page.waitForTimeout(800);
    await this.page.locator('textarea').pressSequentially(remarks, { delay: 100 });
    //await this.page.locator('textarea').fill(remarks);
    await this.page.waitForTimeout(800);
    await this.createButton.click();
    await expect(this.page.getByText('Successfully Saved')).toBeVisible();
    // Esperar a que cargue la vista de detalle con el Reference ID
    await this.page.waitForTimeout(1500);
  }

  async addExpense(expenseType: string, daysAgo: number, amount: string, note: string) {
    await this.addExpenseButton.click();
    const modal = this.page.locator('.oxd-dialog-sheet');
    await expect(modal).toBeVisible();
    await this.page.waitForTimeout(600);

    // Dropdown dentro del modal
    await modal.locator('.oxd-select-text').click();
    await this.page.waitForTimeout(500);
    await this.page.getByRole('option', { name: expenseType }).click();
    await this.page.waitForTimeout(600);

    // Fecha dinámica y monto
    const dynamicDate = this.getFormattedDate(daysAgo);
    await modal.locator('input[placeholder*="yyyy"]').pressSequentially(dynamicDate, { delay: 60 });
    //await modal.locator('input[placeholder*="yyyy"]').fill(dynamicDate);
    await this.page.waitForTimeout(600);

    await modal
      .locator('.oxd-input-group', { has: this.page.locator('label:has-text("Amount")') })
      .locator('input')
      .pressSequentially(amount, { delay: 80 });
      //.fill(amount);
      await this.page.waitForTimeout(600);

    await modal.locator('textarea').pressSequentially(note, { delay: 50 });
    //await modal.locator('textarea').fill(note)
    await this.page.waitForTimeout(800);
    await modal.getByRole('button', { name: 'Save' }).click();
    await expect(this.page.getByText('Successfully Saved')).toBeVisible();  
    await expect(modal).toBeHidden();
  }

  async submitAndVerifyInEmployeeClaims(expectedTotal: string) {
    // Obtener el Reference ID generado antes de enviar
    const referenceIdInput = this.page
      .locator('.oxd-input-group', { has: this.page.locator('label:has-text("Reference Id")') })
      .locator('input');
    const referenceId = await referenceIdInput.inputValue();

    await this.submitButton.click();
    await expect(this.page.locator('.oxd-toast--success')).toBeVisible({ timeout: 10000 });
    // Confirmar éxito o esperar navegación
    await this.page.waitForTimeout(1500);

    // Ir a Employee Claims y validar que el registro aparece con el total esperado
    await this.employeeClaimsTab.click();
    const row = this.page.locator('.oxd-table-card', { hasText: referenceId });
    await expect(row).toBeVisible();
    await expect(row).toContainText('Medical Reimbursement');
    await expect(row).toContainText('Euro');
    await expect(row).toContainText(expectedTotal);

    console.log(`Item found: Reference ID ${referenceId} with a total amount of: '$'${expectedTotal}`)
  }
}