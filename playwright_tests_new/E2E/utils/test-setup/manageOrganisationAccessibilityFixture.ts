import { test as liveTest } from '../../fixtures';
import { setupManageOrgBaseRoutes, setupUserAdminRoutes } from '../../../integration/helpers';

const hostname = process.env.TEST_URL ? new URL(process.env.TEST_URL).hostname : '';
const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(hostname);

export const test = isLoopback
  ? liveTest.extend({
    signedInPage: async ({ page }, use) => {
      await setupManageOrgBaseRoutes(page);
      await setupUserAdminRoutes(page);
      await page.goto('/');
      await use(page);
    }
  })
  : liveTest;

export { expect } from '../../fixtures';
