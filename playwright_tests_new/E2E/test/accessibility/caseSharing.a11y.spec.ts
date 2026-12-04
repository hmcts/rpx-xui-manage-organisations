import { auditAccessibilityPage, type AccessibilityEngine } from '../../utils/accessibility/accessibilityAudit';
import { expect, test } from '../../../integration/fixtures';
import {
  setupAssignedCaseShareRoutes,
  setupUnassignedCaseShareRoutes
} from '../../../integration/helpers';
import {
  assignedImmigrationCase,
  buildRecipientName,
  buildRecipientOptionName,
  immigrationCaseType,
  petSolicitorOne,
  petSolicitorTwo,
  unassignedCaseIds
} from '../../../integration/mocks/caseSharing.mock';
import { AssignedCasesPage } from '../../../integration/page-objects/assigned-cases.po';
import { CaseShareCompletePage } from '../../../integration/page-objects/case-share-complete.po';
import { CaseShareConfirmPage } from '../../../integration/page-objects/case-share-confirm.po';
import { CaseSharingPage } from '../../../integration/page-objects/case-sharing.po';
import { UnassignedCasesPage } from '../../../integration/page-objects/unassigned-cases.po';

const sharedEngines: AccessibilityEngine[] = ['axe', 'wave-like', 'screen-reader'];

test.describe('case sharing accessibility', {
  tag: ['@e2e', '@integration-case-sharing', '@a11y'],
  annotation: { type: 'accessibility-expected-scans', description: '4' }
}, () => {
  test.afterEach(async ({ page }, testInfo) => {
    const prefix = testInfo.title.startsWith('unassigned ') ? 'unassigned' : 'assigned';
    const expected = ['cases list', 'case-share form', 'case-share confirmation', 'case-share complete']
      .map((state) => `${prefix} ${state}`);
    const completed = new Set(testInfo.annotations
      .filter(({ type }) => type === 'accessibility-state-audit')
      .map(({ description }) => description));
    const missing = expected.filter((state) => !completed.has(state));
    if (missing.length > 0) {
      await testInfo.attach('case-sharing-audit-blocked.json', {
        body: JSON.stringify(missing.map((screen) => ({ screen, outcome: 'blocked', browserPageClosed: page.isClosed() }))),
        contentType: 'application/json'
      });
    }
    expect(missing, 'Every case-sharing screen must complete the shared audit').toEqual([]);
  });

  test('unassigned case-sharing list, share, confirm and complete states produce audit evidence', async ({
    manageOrgIntegrationPage: page
  }, testInfo) => {
    const routeState = await setupUnassignedCaseShareRoutes(page);
    const unassignedCasesPage = new UnassignedCasesPage(page);
    const caseSharingPage = new CaseSharingPage(page);
    const confirmPage = new CaseShareConfirmPage(page);
    const completePage = new CaseShareCompletePage(page);
    const recipientName = buildRecipientName(petSolicitorTwo);
    const recipientOptionName = buildRecipientOptionName(petSolicitorTwo);

    await test.step('Audit unassigned cases list', async () => {
      await unassignedCasesPage.gotoUnassignedCases();

      await expect(unassignedCasesPage.pageHeading).toBeVisible();
      await expect(unassignedCasesPage.caseList).toBeVisible();
      await expect(unassignedCasesPage.shareCaseButton).toBeDisabled();
      await expect.poll(() => routeState.caseListRequests.length).toBeGreaterThan(0);
      await auditAccessibilityPage(page, testInfo, {
        defaultEngines: sharedEngines,
        feature: 'Case sharing',
        pageState: 'unassigned cases list',
        strict: false
      });
    });

    await test.step('Audit unassigned share page', async () => {
      await unassignedCasesPage.selectCase(unassignedCaseIds[0]);
      await unassignedCasesPage.selectCase(unassignedCaseIds[1]);
      await expect(unassignedCasesPage.shareCaseButton).toBeEnabled();
      await unassignedCasesPage.startCaseSharing();

      await expect(page).toHaveURL(/\/unassigned-cases\/case-share\?init=true&pageType=unassigned-cases$/);
      await expect(page.getByRole('heading', { name: /Add recipient/ })).toBeVisible();
      await expect.poll(() => routeState.loadedShareCaseIds.length).toBe(1);
      await expect(routeState.loadedShareCaseIds[0]).toEqual(unassignedCaseIds);
      await auditAccessibilityPage(page, testInfo, {
        defaultEngines: sharedEngines,
        feature: 'Case sharing',
        pageState: 'unassigned case-share form',
        strict: false
      });
    });

    await test.step('Audit unassigned share confirmation page', async () => {
      await caseSharingPage.selectRecipient('pet', recipientOptionName);
      await caseSharingPage.addRecipient();
      await caseSharingPage.continueButton.click();

      await expect(page).toHaveURL(/\/unassigned-cases\/case-share-confirm\/unassigned-cases$/);
      await expect(confirmPage.heading).toBeVisible();
      await expect(confirmPage.confirmCaseBlock(unassignedCaseIds[0])).toContainText(recipientName);
      await expect(confirmPage.confirmCaseBlock(unassignedCaseIds[1])).toContainText(recipientName);
      await auditAccessibilityPage(page, testInfo, {
        defaultEngines: sharedEngines,
        feature: 'Case sharing',
        pageState: 'unassigned case-share confirmation',
        strict: false
      });
    });

    await test.step('Audit unassigned share complete page', async () => {
      await confirmPage.confirm();

      await expect.poll(() => routeState.submittedAssignments.length).toBe(1);
      expect(routeState.caseAssignmentRequests).toEqual([
        {
          method: 'POST',
          sharedCaseIds: unassignedCaseIds
        }
      ]);
      await expect(page).toHaveURL(/\/unassigned-cases\/case-share-complete\/unassigned-cases$/);
      await expect(completePage.heading).toBeVisible();
      await auditAccessibilityPage(page, testInfo, {
        defaultEngines: sharedEngines,
        feature: 'Case sharing',
        pageState: 'unassigned case-share complete',
        strict: false
      });
    });
  });

  test('assigned case-sharing list, share, confirm and complete states produce audit evidence', async ({
    manageOrgIntegrationPage: page
  }, testInfo) => {
    const routeState = await setupAssignedCaseShareRoutes(page);
    const assignedCasesPage = new AssignedCasesPage(page);
    const caseSharingPage = new CaseSharingPage(page);
    const confirmPage = new CaseShareConfirmPage(page);
    const completePage = new CaseShareCompletePage(page);
    const existingRecipientName = buildRecipientName(petSolicitorOne);
    const existingRecipientOptionName = buildRecipientOptionName(petSolicitorOne);
    const newRecipientName = buildRecipientName(petSolicitorTwo);
    const newRecipientOptionName = buildRecipientOptionName(petSolicitorTwo);
    const selectedCaseIds = [assignedImmigrationCase.caseReference];

    await test.step('Audit assigned cases list', async () => {
      await assignedCasesPage.gotoAssignedCases();

      await expect(assignedCasesPage.pageHeading).toBeVisible();
      await assignedCasesPage.showAssignedCasesFilter();
      await assignedCasesPage.selectAllAssignedCasesFilter();
      await assignedCasesPage.applyFilter();
      await expect(assignedCasesPage.caseTypeTab(immigrationCaseType)).toBeVisible();
      await expect(assignedCasesPage.caseList).toBeVisible();
      await expect(assignedCasesPage.manageCaseSharingButton).toBeDisabled();
      await expect.poll(() => routeState.caseListRequests.length).toBeGreaterThan(0);
      await auditAccessibilityPage(page, testInfo, {
        defaultEngines: sharedEngines,
        feature: 'Case sharing',
        pageState: 'assigned cases list',
        strict: false
      });
    });

    await test.step('Audit assigned share page', async () => {
      await assignedCasesPage.openCaseTypeTab(immigrationCaseType);
      await assignedCasesPage.selectCase(assignedImmigrationCase.caseReference);
      await expect(assignedCasesPage.manageCaseSharingButton).toBeEnabled();
      await assignedCasesPage.startCaseSharing();

      await expect(page).toHaveURL((url) =>
        url.pathname === '/cases/case-share' && url.searchParams.get('init') === 'true' &&
        url.searchParams.get('pageType') === 'assigned-cases'
      );
      await expect(page.getByRole('heading', { name: 'Manage shared access to a case' })).toBeVisible();
      await expect.poll(() => routeState.loadedShareCaseIds.length).toBe(1);
      await expect(routeState.loadedShareCaseIds[0]).toEqual(selectedCaseIds);
      await auditAccessibilityPage(page, testInfo, {
        defaultEngines: sharedEngines,
        feature: 'Case sharing',
        pageState: 'assigned case-share form',
        strict: false
      });
    });

    await test.step('Audit assigned share confirmation page', async () => {
      await caseSharingPage.showAllCaseSections();
      await caseSharingPage.selectRecipient('pet', newRecipientOptionName);
      await caseSharingPage.addRecipient();
      await caseSharingPage.removeRecipientFromAllCases(existingRecipientOptionName);
      await caseSharingPage.continueButton.click();

      await expect(page).toHaveURL(/\/cases\/case-share-confirm\/assigned-cases$/);
      await expect(confirmPage.heading).toBeVisible();
      for (const caseId of selectedCaseIds) {
        const confirmBlock = confirmPage.confirmCaseBlock(caseId);

        await expect(confirmBlock).toContainText(newRecipientName);
        await expect(confirmBlock).toContainText(existingRecipientName);
      }
      await auditAccessibilityPage(page, testInfo, {
        defaultEngines: sharedEngines,
        feature: 'Case sharing',
        pageState: 'assigned case-share confirmation',
        strict: false
      });
    });

    await test.step('Audit assigned share complete page', async () => {
      await confirmPage.confirm();

      await expect.poll(() => routeState.submittedAssignments.length).toBe(1);
      expect(routeState.caseAssignmentRequests).toEqual([
        {
          method: 'POST',
          sharedCaseIds: selectedCaseIds
        }
      ]);
      await expect(page).toHaveURL(/\/cases\/case-share-complete\/assigned-cases$/);
      await expect(completePage.heading).toBeVisible();
      await auditAccessibilityPage(page, testInfo, {
        defaultEngines: sharedEngines,
        feature: 'Case sharing',
        pageState: 'assigned case-share complete',
        strict: false
      });
    });
  });
});
