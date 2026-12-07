import type { Page } from '@playwright/test';
import { setupManageOrgBaseRoutes, setupRegisterOrganisationRoutes } from '../../../integration/helpers';

export async function setupLocalRegistrationAccessibilityRoutes(page: Page, baseURL: string | undefined): Promise<void> {
  if (!baseURL || !['localhost', '127.0.0.1', '[::1]'].includes(new URL(baseURL).hostname)) {
    return;
  }
  await setupManageOrgBaseRoutes(page);
  await setupRegisterOrganisationRoutes(page);
}
