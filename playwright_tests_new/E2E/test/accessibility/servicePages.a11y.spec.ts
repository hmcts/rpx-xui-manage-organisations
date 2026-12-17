import { expect, test } from '../../fixtures';
import { auditAccessibilityPage, type AccessibilityEngine } from '../../utils/accessibility/accessibilityAudit';
import { setupManageOrgBaseRoutes } from '../../../integration/helpers';

const engines: AccessibilityEngine[] = ['axe', 'wave-like', 'screen-reader'];
const servicePages = [
  ['/cookies', 'Cookies'],
  ['/privacy-policy', 'Privacy policy'],
  ['/terms-and-conditions', 'Terms and conditions'],
  ['/terms-and-conditions-register-other-org', 'TERMS AND CONDITIONS'],
  ['/sitemap', 'Site map'],
  ['/accessibility', /Accessibility statement/i],
  ['/get-help', 'Get help'],
  ['/access-denied', 'You cannot use Manage Organisations with this account'],
  ['/service-down', 'Sorry, there is a problem with the service'],
  ['/idle-sign-out', 'We have signed you out']
] as const;

test.describe('Manage Organisations service pages', { tag: ['@a11y'] }, () => {
  for (const [path, heading] of servicePages) {
    test(path, async ({ page }, testInfo) => {
      await setupManageOrgBaseRoutes(page);
      await page.goto(path);
      await expect(page).toHaveURL((url) => url.pathname === path);
      await expect.soft(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
      await auditAccessibilityPage(page, testInfo, { defaultEngines: engines, feature: 'Service pages', pageState: path });
    });
  }

  for (const path of ['/access-denied', '/register-org-new/service-down']) {
    test(`skip link focuses main content on ${path}`, async ({ page }) => {
      await setupManageOrgBaseRoutes(page);
      await page.goto(path);
      await expect(page).toHaveURL((url) => url.pathname === path);
      const main = page.locator('main#content');
      await expect(main).toBeVisible();

      await page.getByRole('link', { name: 'Skip to main content' }).press('Enter');

      await expect(main).toBeFocused();
      await expect(page).toHaveURL((url) => url.pathname === path);
    });
  }
});
