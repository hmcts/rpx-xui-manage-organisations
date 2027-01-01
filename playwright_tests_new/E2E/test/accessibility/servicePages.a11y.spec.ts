import { expect, test } from '../../fixtures';
import { auditAccessibilityPage, type AccessibilityEngine } from '../../utils/accessibility/accessibilityAudit';
import { setupManageOrgBaseRoutes } from '../../../integration/helpers';

const engines: AccessibilityEngine[] = ['axe', 'wave-like', 'screen-reader'];
const servicePages: readonly [path: string, heading: string | RegExp, checkSkipLink?: boolean][] = [
  ['/cookies', 'Cookies'],
  ['/privacy-policy', 'Privacy policy'],
  ['/terms-and-conditions', 'Terms and conditions'],
  ['/terms-and-conditions-register-other-org', 'TERMS AND CONDITIONS'],
  ['/sitemap', 'Site map'],
  ['/accessibility', /Accessibility statement/i],
  ['/get-help', 'Get help'],
  ['/access-denied', 'You cannot use Manage Organisations with this account', true],
  ['/service-down', 'Sorry, there is a problem with the service'],
  ['/register-org-new/service-down', 'Sorry, there is a problem with the service', true],
  ['/idle-sign-out', 'We have signed you out']
];

test.describe('Manage Organisations service pages', { tag: ['@a11y'] }, () => {
  for (const [path, heading, checkSkipLink] of servicePages) {
    test(path, async ({ page }, testInfo) => {
      await setupManageOrgBaseRoutes(page);
      await page.goto(path);
      await expect(page).toHaveURL((url) => url.pathname === path);
      await expect.soft(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
      if (checkSkipLink) {
        await test.step('Skip link focuses main content', async () => {
          const main = page.locator('main#content');
          await expect(main).toBeVisible();
          await page.getByRole('link', { name: 'Skip to main content' }).press('Enter');
          await expect(main).toBeFocused();
          await expect(page).toHaveURL((url) => url.pathname === path);
        });
      }
      await auditAccessibilityPage(page, testInfo, { defaultEngines: engines, feature: 'Service pages', pageState: path });
    });
  }
});
