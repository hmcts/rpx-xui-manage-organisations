import { expect, test } from '../../fixtures';
import { AssignedCasesPage } from '../../page-objects/assigned-cases.po';
import { setupUnassignedCaseListRoutes } from '../../helpers/caaCaseListMockRoutes.helper';

test.describe('Manage Organisations SRT responsive evidence', { tag: ['@integration', '@integration-organisation'] }, () => {
  test('case list and primary navigation remain usable at a narrow mobile width', async ({ manageOrgIntegrationPage: page }) => {
    await setupUnassignedCaseListRoutes(page);
    const casesPage = new AssignedCasesPage(page);

    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/');
    await page.getByRole('link', { name: 'Cases', exact: true }).click();

    await expect(casesPage.pageHeading).toBeVisible();
    await expect(casesPage.caseList).toBeVisible();
    await expect(casesPage.caseList.getByRole('row').nth(1)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Cases', exact: true })).toBeVisible();

    const layout = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      mainWidth: document.querySelector('main')?.scrollWidth ?? 0,
      mainClientWidth: document.querySelector('main')?.clientWidth ?? 0
    }));

    expect(layout.documentWidth, `Document should not overflow at ${layout.viewportWidth}px`).toBeLessThanOrEqual(
      layout.viewportWidth
    );
    expect(layout.mainWidth, 'Main content should fit its responsive container').toBeLessThanOrEqual(layout.mainClientWidth);
  });
});
