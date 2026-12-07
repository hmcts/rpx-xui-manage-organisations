import { recordAccessibilityCheck } from '../../utils/accessibility/accessibilityCheckEvidence';
import { expect, test, usesLocalManageOrganisationFixtures } from '../../utils/test-setup/manageOrganisationAccessibilityFixture';
import { auditAccessibilityPage, type AccessibilityEngine } from '../../utils/accessibility/accessibilityAudit';

const accessibilityEngines: AccessibilityEngine[] = ['axe', 'wave-like', 'screen-reader'];

const auditManageOrganisationPage = async (
  page: Parameters<typeof auditAccessibilityPage>[0],
  testInfo: Parameters<typeof auditAccessibilityPage>[1],
  pageState: string
): Promise<void> => {
  await page.setViewportSize({ width: 320, height: 800 });
  const viewportWidth = await page.evaluate(() => window.innerWidth);
  const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect.soft(documentWidth, 'The page should reflow without horizontal scrolling at 320 CSS pixels').toBeLessThanOrEqual(
    viewportWidth
  );
  await page.keyboard.press('Tab');
  const keyboardReachedFocusableElement = await page.evaluate(() => document.activeElement !== document.body);
  expect.soft(keyboardReachedFocusableElement, 'Tab should move focus to a visible page control').toBe(true);
  await expect.soft(page.locator(':focus')).toBeVisible();
  await auditAccessibilityPage(page, testInfo, {
    defaultEngines: accessibilityEngines,
    feature: 'Manage Organisations',
    pageState
  });
};

test.describe('authenticated Manage Organisation accessibility @a11y', () => {
  test.beforeEach(async ({ signedInPage }) => {
    await expect(signedInPage.getByRole('link', { name: 'Organisation', exact: true })).toBeVisible();
  });

  test(
    'organisation details page has no automatically detectable accessibility violations',
    { tag: ['@e2e', '@a11y', '@organisation'] },
    async ({ signedInPage, organisationPage }, testInfo) => {
      await organisationPage.open();

      await expect(organisationPage.heading).toBeVisible();
      await expect(organisationPage.root).toBeVisible();
      await auditManageOrganisationPage(signedInPage, testInfo, 'organisation details');
    }
  );

  test(
    'users page has no automatically detectable accessibility violations',
    { tag: ['@e2e', '@a11y', '@user-admin'] },
    async ({ signedInPage, usersPage }, testInfo) => {
      await usersPage.open();

      await expect(usersPage.heading).toBeVisible();
      await expect(usersPage.inviteUserButton).toBeVisible();
      await expect(usersPage.userList).toBeVisible();
      const userRows = usersPage.userList.locator('tbody tr');
      const rowCount = await userRows.count();
      for (let index = 0; index < rowCount; index++) {
        const status = userRows.nth(index).locator('td:nth-child(3)');
        await expect(status).toBeVisible();
        await expect(status).toContainText(/\S/);
      }
      await auditManageOrganisationPage(signedInPage, testInfo, 'users list');
    }
  );

  test(
    'invite user page has no automatically detectable accessibility violations',
    { tag: ['@e2e', '@a11y', '@user-admin'] },
    async ({ signedInPage, usersPage }, testInfo) => {
      await usersPage.open();
      await usersPage.inviteUserButton.focus();
      await signedInPage.keyboard.press('Enter');
      await recordAccessibilityCheck(testInfo, 'Invite user form', 'ATCE-15', 'Enter opens the invite form', () =>
        expect.soft(usersPage.inviteUserHeading).toBeVisible({ timeout: 3000 })
      );
      if (!(await usersPage.inviteUserHeading.isVisible())) {
        await usersPage.openInviteUser();
      }
      await expect(usersPage.inviteUserHeading).toBeVisible();
      await expect(usersPage.firstNameInput).toBeVisible();
      await expect(usersPage.lastNameInput).toBeVisible();
      await expect(usersPage.emailInput).toBeVisible();
      await auditManageOrganisationPage(signedInPage, testInfo, 'invite user form');
    }
  );

  test(
    'invite user validation state has no automatically detectable accessibility violations',
    { tag: ['@e2e', '@a11y', '@user-admin', '@validation'] },
    async ({ signedInPage, usersPage }, testInfo) => {
      await usersPage.open();
      await usersPage.openInviteUser();
      await usersPage.submitInvite();

      await expect(usersPage.validationSummaryError('Enter first name')).toBeVisible();
      await expect(usersPage.validationSummaryError('Enter last name')).toBeVisible();
      await expect(usersPage.validationSummaryError('Enter a valid email address')).toBeVisible();
      await recordAccessibilityCheck(testInfo, 'Invite user validation', 'ATCE-3', 'Focused summary with links for all invalid fields', async () => {
        await expect.soft(signedInPage.locator('#errorSummary')).toBeFocused({ timeout: 3000 });
        for (const name of ['Enter first name', 'Enter last name', 'Enter a valid email address']) {
          await expect.soft(signedInPage.getByRole('alert').getByRole('link', { name, exact: true })).toBeVisible({ timeout: 3000 });
        }
      });
      if (!(await usersPage.isManageUserPage())) {
        await expect(usersPage.validationSummaryError('You must select at least one action')).toBeVisible();
      }
      await auditManageOrganisationPage(signedInPage, testInfo, 'invite user validation');
    }
  );

  test(
    'active user details page has actionable accessibility evidence',
    { tag: ['@e2e', '@a11y', '@user-admin'] },
    async ({ signedInPage, usersPage }, testInfo) => {
      await usersPage.open();
      if (usesLocalManageOrganisationFixtures) {
        await expect(usersPage.userRowByStatus('Active').getByRole('link')).toBeVisible();
      }
      await usersPage.openFirstActiveUser();

      await expect(usersPage.userDetails.or(usersPage.userDetailsHeading).first()).toBeVisible();
      await auditManageOrganisationPage(signedInPage, testInfo, 'active user details');
    }
  );
});
