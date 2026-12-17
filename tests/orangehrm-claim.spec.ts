import { test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { ClaimPage } from '../pages/ClaimPage';

test.describe('OrangeHRM - Claim Module Automation', () => {
  test('Submit Medical Reimbursement Claim in Euros with two expenses', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const claimPage = new ClaimPage(page);

    // 1. Login con credenciales demo de OrangeHRM
    await loginPage.goto();
    await loginPage.login('Admin', 'admin123');

    // 2. Navegar a Claim -> Submit Claim y crear el reclamo
    await claimPage.navigateToSubmitClaim();
    await claimPage.createClaimRequest(
      'Medical Reimbursement',
      'Euro',
      'Medical reimbursement automated test'
    );

    // 3. Agregar primer gasto (hace 2 semanas = 14 días)
    await claimPage.addExpense(
      'Planned Surgery',
      14,
      '150.00',
      'Medical consultation two weeks ago'
    );

    // 4. Agregar segundo gasto (hace 1 semana = 7 días)
    await claimPage.addExpense(
      'Transport',
      7,
      '50.00',
      'Hospital transport one week ago'
    );

    // 5. Enviar Claim y validar en Employee Claims que el total sea 200.00
    await claimPage.submitAndVerifyInEmployeeClaims('200.00');
  });
});