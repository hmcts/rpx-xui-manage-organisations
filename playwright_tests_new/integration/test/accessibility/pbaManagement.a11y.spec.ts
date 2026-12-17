import { expect, test } from '../../fixtures';
import { setupPbaManagementRoutes } from '../../helpers';
import {
  pbaExistingAccount,
  pbaInvalidAccount,
  pbaNewAccount
} from '../../mocks/pbaManagement.mock';
import { PbaManagementPage } from '../../page-objects/pba-management.po';
import { auditAccessibilityPage, type AccessibilityEngine } from '../../../E2E/utils/accessibility/accessibilityAudit';

const accessibilityEngines: AccessibilityEngine[] = ['axe', 'wave-like', 'screen-reader'];

test.describe('PBA management accessibility', {
  tag: ['@integration', '@integration-pba-management', '@a11y']
}, () => {
  test('invalid PBA feedback and add/remove check remain accessible', async ({
    manageOrgIntegrationPage: page
  }, testInfo) => {
    const routeState = await setupPbaManagementRoutes(page);
    const pbaManagementPage = new PbaManagementPage(page);

    await pbaManagementPage.openOrganisation();
    await pbaManagementPage.openPbaManagement();
    await pbaManagementPage.addPbaNumber(pbaInvalidAccount);

    await expect(page.getByRole('textbox', { name: 'PBA Number' })).toBeVisible();
    await expect(pbaManagementPage.validationMessage('Enter a valid payment by account number')).toBeVisible();
    await expect(pbaManagementPage.continueButton).toBeDisabled();
    await page.setViewportSize({ width: 320, height: 800 });
    const viewportWidth = await page.evaluate(() => window.innerWidth);
    const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect.soft(documentWidth, 'The page should reflow without horizontal scrolling at 320 CSS pixels').toBeLessThanOrEqual(
      viewportWidth
    );
    await page.keyboard.press('Tab');
    expect.soft(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
    await expect.soft(page.locator(':focus')).toBeVisible();
    await auditAccessibilityPage(page, testInfo, {
      defaultEngines: accessibilityEngines,
      feature: 'PBA management',
      pageState: 'invalid account feedback'
    });

    await pbaManagementPage.pbaInput(0).fill(pbaNewAccount);
    await pbaManagementPage.pbaInput(0).blur();
    await pbaManagementPage.removeExistingPba(pbaExistingAccount);
    await pbaManagementPage.continueToCheckPage();

    await expect(pbaManagementPage.checkPbaAccountsHeading).toBeVisible();
    await expect(pbaManagementPage.checkSummaryRow('Accounts to be added')).toContainText(pbaNewAccount);
    await expect(pbaManagementPage.checkSummaryRow('Accounts to be removed')).toContainText(pbaExistingAccount);
    await expect(page.getByText(/Removed accounts must be verified again before you can use them for Payment by Account \(PBA\)\./)).toBeVisible();
    const changeLink = pbaManagementPage.checkSummaryRow('Accounts to be added')
      .getByRole('link', { name: 'Change Payment by Account (PBA)' });
    await expect(changeLink).toBeVisible();
    await page.setViewportSize({ width: 320, height: 800 });
    const checkPageViewportWidth = await page.evaluate(() => window.innerWidth);
    const checkPageDocumentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect.soft(
      checkPageDocumentWidth,
      'The check-accounts page should reflow without horizontal scrolling at 320 CSS pixels'
    ).toBeLessThanOrEqual(checkPageViewportWidth);
    await page.keyboard.press('Tab');
    expect.soft(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
    await expect.soft(page.locator(':focus')).toBeVisible();
    await auditAccessibilityPage(page, testInfo, {
      defaultEngines: accessibilityEngines,
      feature: 'PBA management',
      pageState: 'check accounts'
    });

    await changeLink.press('Enter');
    await expect(page).toHaveURL(/\/organisation\/update-pba-numbers$/);
    expect(routeState.updatePbaRequests).toHaveLength(0);
  });
});
