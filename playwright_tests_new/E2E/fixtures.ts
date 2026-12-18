import { test as base } from '@playwright/test';
import type { BrowserContext, Locator, Page } from '@playwright/test';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { PageFixtures, pageFixtures } from './page-objects/pages/page.fixtures';
import { setPhase } from '../common/analytics/phase';
import { flushPendingServiceFailures, listenForBrowserServiceFailures } from '../common/analytics/serviceFailure';
import { publishSessionState, resolveSessionStatePath } from '../common/sessionState';

type ManageOrgUserRole = 'base' | 'roo';

type ManageOrgTestUser = {
  email: string;
  password: string;
  role: ManageOrgUserRole;
};

type SignedInUser = {
  email: string;
  role: ManageOrgUserRole;
};

type AuthFixtures = {
  analyticsServiceFailures: void;
  signedInPage: Page;
  signedInUser: SignedInUser;
};

type AuthWorkerFixtures = {
  manageOrgUserRole: ManageOrgUserRole;
  manageOrgStorageStatePath: string;
};

type StoredAuthState = {
  cookies?: Parameters<BrowserContext['addCookies']>[0];
};

const userEnvByRole: Record<ManageOrgUserRole, { email: string; password: string }> = {
  base: {
    email: 'TEST_USER1_EMAIL',
    password: 'TEST_USER1_PASSWORD'
  },
  roo: {
    email: 'TEST_ROO_EMAIL',
    password: 'TEST_ROO_PASSWORD'
  }
};

const isManageOrgUserRole = (role: string | undefined): role is ManageOrgUserRole => role === 'base' || role === 'roo';

const resolveConfiguredUserRole = (): ManageOrgUserRole => {
  const configuredRole = process.env.MANAGE_ORG_TEST_USER_ROLE;
  if (!configuredRole) {
    return 'base';
  }
  if (!isManageOrgUserRole(configuredRole)) {
    throw new Error('MANAGE_ORG_TEST_USER_ROLE must be either base or roo.');
  }
  return configuredRole;
};

const resolveTestUser = (role: ManageOrgUserRole = 'base'): ManageOrgTestUser => {
  const envNames = userEnvByRole[role];
  const email = process.env[envNames.email];
  const password = process.env[envNames.password];

  if (!email || !password) {
    throw new Error(
      `Missing Playwright credentials for ${role} user. Populate ${envNames.email} and ${envNames.password} with yarn env:populate:aat or local secure env values.`
    );
  }

  return { email, password, role };
};

const resolveStorageStatePath = (role: ManageOrgUserRole, browserName: string, workerIndex: number): string => {
  const identity = process.env[userEnvByRole[role].email] || role;
  const host = new URL(process.env.TEST_URL || 'https://manage-org.aat.platform.hmcts.net/').hostname.replace(
    /[^a-zA-Z0-9.-]/g,
    '-'
  );
  return resolveSessionStatePath(`ui-${browserName}-${role}-${host}-worker-${workerIndex}`, identity);
};

const applyStoredAuthState = async (page: Page, storageStatePath: string): Promise<void> => {
  if (!existsSync(storageStatePath)) {
    return;
  }

  let state: StoredAuthState;
  try {
    state = JSON.parse(readFileSync(storageStatePath, 'utf-8')) as StoredAuthState;
  } catch {
    return;
  }

  if (Array.isArray(state.cookies) && state.cookies.length > 0) {
    await page.context().addCookies(state.cookies);
  }
};

const isVisibleWithin = async (locator: Locator, timeout: number): Promise<boolean> => {
  try {
    await locator.waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
};

export const test = base.extend<PageFixtures & AuthFixtures, AuthWorkerFixtures>({
  ...pageFixtures,
  manageOrgUserRole: [resolveConfiguredUserRole(), { option: true, scope: 'worker' }],
  manageOrgStorageStatePath: [
    async ({ browserName, manageOrgUserRole }, use, workerInfo) => {
      const storageStatePath = resolveStorageStatePath(manageOrgUserRole, browserName, workerInfo.workerIndex);
      mkdirSync(dirname(storageStatePath), { recursive: true, mode: 0o700 });
      await use(storageStatePath);
    },
    { scope: 'worker' }
  ],
  signedInUser: async ({ manageOrgUserRole }, use) => {
    const { email, role } = resolveTestUser(manageOrgUserRole);
    await use({ email, role });
  },
  // Records browser responses with status >= 400 (or slow ones) and attaches them as `service-failure` evidence when the
  // test did not pass. Fail-open; it never changes a test outcome.
  analyticsServiceFailures: [
    async ({ page }, use, testInfo) => {
      const listener = listenForBrowserServiceFailures(page);
      await flushPendingServiceFailures(testInfo);
      await use();
      if (['failed', 'timedOut', 'interrupted'].includes(testInfo.status ?? '')) {
        await listener.flush(testInfo);
      }
    },
    { auto: true }
  ],
  signedInPage: async ({ page, idamPage, manageOrgStorageStatePath, manageOrgUserRole }, use, testInfo) => {
    setPhase(testInfo, 'auth');
    const testUser = resolveTestUser(manageOrgUserRole);
    const organisationLink = page.getByRole('link', { name: 'Organisation', exact: true });
    await applyStoredAuthState(page, manageOrgStorageStatePath);
    await page.goto('');
    if (!(await isVisibleWithin(organisationLink, 10_000))) {
      await page.context().clearCookies();
      await page.goto('');
      await idamPage.signIn(testUser.email, testUser.password);
      await organisationLink.waitFor({ state: 'visible' });
      await publishSessionState(page.context(), manageOrgStorageStatePath);
    }
    await organisationLink.waitFor({ state: 'visible' });
    setPhase(testInfo, 'test');
    await use(page);
  }
});
export { expect } from '@playwright/test';
