import { recordAccessibilityCheck } from '../../utils/accessibility/accessibilityCheckEvidence';
import { setupLocalRegistrationAccessibilityRoutes } from '../../utils/test-setup/localRegistrationAccessibilityRoutes';
import { test, expect } from '../../fixtures';
import type { RegisterOrganisationPage } from '../../page-objects/pages/register-organisation.po';
import { auditAccessibilityPage, type AccessibilityEngine } from '../../utils/accessibility/accessibilityAudit';
import { createRegisterOrganisationData } from '../../utils/test-setup/register-organisation-data';
import {
  completeMinimumRegisterOrganisationJourney,
  completeOptionalRegisterOrganisationJourney
} from '../../utils/test-setup/register-organisation-journeys';

type RegisterOrganisationRoute = {
  name: string;
  path: string;
  component: string;
};

type RegisterOrganisationValidationState = RegisterOrganisationRoute & {
  expectedErrors: readonly string[];
  expectedFocusTargets?: readonly string[];
  prepare?: (registerOrganisationPage: RegisterOrganisationPage) => Promise<void>;
};

type RegisterOrganisationInteractiveState = RegisterOrganisationRoute & {
  expectedSelectors: readonly string[];
  prepare: (registerOrganisationPage: RegisterOrganisationPage) => Promise<void>;
};

type RegisterOrganisationJourneyState = {
  name: string;
  expectedErrors?: readonly string[];
  expectedSelectors: readonly string[];
  prepare: (registerOrganisationPage: RegisterOrganisationPage) => Promise<void>;
};

const registerOrganisationPages = [
  {
    name: 'before you start',
    path: 'register',
    component: 'app-before-you-start'
  },
  {
    name: 'company house details',
    path: 'company-house-details',
    component: 'app-company-house-details'
  },
  {
    name: 'organisation type',
    path: 'organisation-type',
    component: 'app-organisation-type'
  },
  {
    name: 'regulatory organisation type',
    path: 'regulatory-organisation-type',
    component: 'app-regulatory-organisation-type'
  },
  {
    name: 'document exchange reference',
    path: 'document-exchange-reference',
    component: 'app-document-exchange-reference'
  },
  {
    name: 'document exchange reference details',
    path: 'document-exchange-reference-details',
    component: 'app-document-exchange-reference-details'
  },
  {
    name: 'organisation services access',
    path: 'organisation-services-access',
    component: 'app-organisation-services-access'
  },
  {
    name: 'payment by account',
    path: 'payment-by-account',
    component: 'app-payment-by-account'
  },
  {
    name: 'payment by account details',
    path: 'payment-by-account-details',
    component: 'app-payment-by-account-details'
  },
  {
    name: 'registered address',
    path: 'registered-address/external',
    component: 'app-registered-address'
  },
  {
    name: 'individual registered with regulator',
    path: 'individual-registered-with-regulator',
    component: 'app-individual-registered-with-regulator'
  },
  {
    name: 'individual registered with regulator details',
    path: 'individual-registered-with-regulator-details',
    component: 'app-individual-registered-with-regulator-details'
  },
  {
    name: 'contact details',
    path: 'contact-details',
    component: 'app-contact-details'
  },
  {
    name: 'registration submitted',
    path: 'registration-submitted',
    component: 'app-registration-submitted'
  },
  {
    name: 'check your answers',
    path: 'check-your-answers',
    component: 'app-check-your-answers'
  }
] as const satisfies readonly RegisterOrganisationRoute[];

const registerOrganisationValidationStates: readonly RegisterOrganisationValidationState[] = [
  {
    name: 'organisation type missing selection',
    path: 'organisation-type',
    component: 'app-organisation-type',
    expectedErrors: ['Please select an organisation']
  },
  {
    name: 'company house details missing organisation name',
    path: 'company-house-details',
    component: 'app-company-house-details',
    expectedErrors: ['Enter an organisation name']
  },
  {
    name: 'company house details invalid company number',
    path: 'company-house-details',
    component: 'app-company-house-details',
    expectedErrors: ['Enter a valid Companies House number'],
    expectedFocusTargets: ['#company-house-number'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.organisationNameInput.fill('Playwright A11y Organisation');
      await registerOrganisationPage.companyHouseNumberInput.fill('ABC');
      await registerOrganisationPage.continueWith();
    }
  },
  {
    name: 'registered address missing postcode',
    path: 'registered-address/external',
    component: 'app-registered-address',
    expectedErrors: ['Enter a valid postcode']
  },
  {
    name: 'document exchange missing selection',
    path: 'document-exchange-reference',
    component: 'app-document-exchange-reference',
    expectedErrors: ['Please select an option']
  },
  {
    name: 'document exchange details invalid reference',
    path: 'document-exchange-reference-details',
    component: 'app-document-exchange-reference-details',
    expectedErrors: ['Enter valid DX number', 'Enter valid DX exchange'],
    expectedFocusTargets: ['#dx-number', '#dx-exchange'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.dxNumberInput.fill('12345678912345');
      await registerOrganisationPage.dxExchangeInput.fill('123456789123456789123');
      await registerOrganisationPage.continueWith();
    }
  },
  {
    name: 'regulatory organisation missing selection',
    path: 'regulatory-organisation-type',
    component: 'app-regulatory-organisation-type',
    expectedErrors: ['Please select a regulatory organisation']
  },
  {
    name: 'regulatory organisation missing registration reference',
    path: 'regulatory-organisation-type',
    component: 'app-regulatory-organisation-type',
    expectedErrors: ['Enter a registration reference'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.regulatorTypeSelect.selectOption({
        label: 'Solicitor Regulation Authority (SRA)'
      });
      await registerOrganisationPage.continueWith();
    }
  },
  {
    name: 'organisation services missing selection',
    path: 'organisation-services-access',
    component: 'app-organisation-services-access',
    expectedErrors: ['Please select at least one service']
  },
  {
    name: 'payment by account missing selection',
    path: 'payment-by-account',
    component: 'app-payment-by-account',
    expectedErrors: ['Please select an option']
  },
  {
    name: 'payment by account details invalid PBA number',
    path: 'payment-by-account-details',
    component: 'app-payment-by-account-details',
    expectedErrors: ['Enter a valid PBA number'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.fillPaymentByAccountNumber('PBAABC1234');
      await registerOrganisationPage.continueWith();
    }
  },
  {
    name: 'payment by account details duplicate PBA number',
    path: 'payment-by-account-details',
    component: 'app-payment-by-account-details',
    expectedErrors: ['You have entered this PBA number more than once'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.fillPaymentByAccountNumber('PBA1234567');
      await registerOrganisationPage.addAnotherPbaButton.click();
      await registerOrganisationPage.fillPaymentByAccountNumber('PBA1234567', 1);
      await registerOrganisationPage.continueWith();
    }
  },
  {
    name: 'contact details missing required fields',
    path: 'contact-details',
    component: 'app-contact-details',
    expectedErrors: ['Enter first name', 'Enter last name', 'Enter email address']
  },
  {
    name: 'contact details missing last name and email',
    path: 'contact-details',
    component: 'app-contact-details',
    expectedErrors: ['Enter last name', 'Enter email address'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.firstNameInput.fill('Playwright');
      await registerOrganisationPage.continueWith();
    }
  },
  {
    name: 'contact details missing email',
    path: 'contact-details',
    component: 'app-contact-details',
    expectedErrors: ['Enter email address'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.firstNameInput.fill('Playwright');
      await registerOrganisationPage.lastNameInput.fill('Accessibility');
      await registerOrganisationPage.continueWith();
    }
  },
  {
    name: 'contact details invalid email',
    path: 'contact-details',
    component: 'app-contact-details',
    expectedErrors: ['Enter email address'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.firstNameInput.fill('Playwright');
      await registerOrganisationPage.lastNameInput.fill('Accessibility');
      await registerOrganisationPage.workEmailAddressInput.fill('not-an-email');
      await registerOrganisationPage.continueWith();
    }
  },
  {
    name: 'individual regulator missing selection',
    path: 'individual-registered-with-regulator',
    component: 'app-individual-registered-with-regulator',
    expectedErrors: ['Please select an option']
  },
  {
    name: 'individual regulator details missing selection',
    path: 'individual-registered-with-regulator-details',
    component: 'app-individual-registered-with-regulator-details',
    expectedErrors: ['Please select a regulatory organisation']
  },
  {
    name: 'individual regulator details missing registration reference',
    path: 'individual-registered-with-regulator-details',
    component: 'app-individual-registered-with-regulator-details',
    expectedErrors: ['Enter a registration reference'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.regulatorTypeSelect.selectOption({
        label: 'Solicitor Regulation Authority (SRA)'
      });
      await registerOrganisationPage.continueWith();
    }
  }
] as const satisfies readonly RegisterOrganisationValidationState[];

const registerOrganisationInteractiveStates = [
  {
    name: 'registered address manual UK address',
    path: 'registered-address/external',
    component: 'app-registered-address',
    expectedSelectors: ['#addressLine1', '#postTown', '#postCode'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.manualAddressLink.click();
      await registerOrganisationPage.ukAddressYesRadio.check();
    }
  },
  {
    name: 'registered address manual international address',
    path: 'registered-address/external',
    component: 'app-registered-address',
    expectedSelectors: ['#addressLine1', '#postTown', '#country'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.manualAddressLink.click();
      await registerOrganisationPage.ukAddressNoRadio.check();
    }
  },
  {
    name: 'registered address lookup results',
    path: 'registered-address/external',
    component: 'app-registered-address',
    expectedSelectors: ['#addressList'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.postcodeInput.fill('SW1A 1AA');
      await registerOrganisationPage.findAddressButton.click();
      await registerOrganisationPage.addressList.waitFor({ state: 'visible' });
    }
  },
  {
    name: 'regulatory organisation other regulator fields',
    path: 'regulatory-organisation-type',
    component: 'app-regulatory-organisation-type',
    expectedSelectors: ['#regulator-name0', '#organisation-registration-number0'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.regulatorTypeSelect.selectOption({ label: 'Other' });
    }
  },
  {
    name: 'payment by account additional PBA row',
    path: 'payment-by-account-details',
    component: 'app-payment-by-account-details',
    expectedSelectors: ['#pba-number-0', '#pba-number-1'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.addAnotherPbaButton.click();
    }
  },
  {
    name: 'individual regulator other regulator fields',
    path: 'individual-registered-with-regulator-details',
    component: 'app-individual-registered-with-regulator-details',
    expectedSelectors: ['#regulator-name0', '#organisation-registration-number0'],
    prepare: async (registerOrganisationPage) => {
      await registerOrganisationPage.regulatorTypeSelect.selectOption({ label: 'Other' });
    }
  }
] as const satisfies readonly RegisterOrganisationInteractiveState[];

const termsAndConditionsError = 'Please select checkbox to confirm you have read and understood the terms and conditions';

const registerOrganisationJourneyStates: readonly RegisterOrganisationJourneyState[] = [
  {
    name: 'check your answers optional journey',
    expectedSelectors: ['#confirm-terms-and-conditions'],
    prepare: async (registerOrganisationPage) => {
      await completeOptionalRegisterOrganisationJourney(
        registerOrganisationPage,
        createRegisterOrganisationData()
      );
    }
  },
  {
    name: 'check your answers minimum journey',
    expectedSelectors: ['#confirm-terms-and-conditions'],
    prepare: async (registerOrganisationPage) => {
      await completeMinimumRegisterOrganisationJourney(
        registerOrganisationPage,
        createRegisterOrganisationData()
      );
    }
  },
  {
    name: 'check your answers terms and conditions error',
    expectedErrors: [termsAndConditionsError],
    expectedSelectors: ['#confirm-terms-and-conditions'],
    prepare: async (registerOrganisationPage) => {
      await completeOptionalRegisterOrganisationJourney(
        registerOrganisationPage,
        createRegisterOrganisationData()
      );
      await registerOrganisationPage.continueWith('Confirm and submit');
    }
  }
] as const satisfies readonly RegisterOrganisationJourneyState[];

const accessibilityEngines: AccessibilityEngine[] = ['axe', 'wave-like', 'screen-reader'];

const auditRegistrationState = async (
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
    feature: 'Register Organisation',
    pageState
  });
};

test.describe('register organisation accessibility @a11y', () => {
  test.beforeEach(async ({ page, baseURL }) => {
    await setupLocalRegistrationAccessibilityRoutes(page, baseURL);
  });

  test(
    'ATCE-16: distinct registration steps identify the page in the browser title',
    {
      tag: ['@e2e', '@a11y', '@registration']
    },
    async ({ page, registerOrganisationPage }, testInfo) => {
      const steps = [
        ['company-house-details', 'What is your organisation name and Companies House number?'],
        ['payment-by-account', 'Does your organisation have a payment by account number?'],
        ['payment-by-account-details', 'What PBA numbers does your organisation use?']
      ] as const;
      const titles: Array<{ path: string; title: string }> = [];
      for (const [path, heading] of steps) {
        await registerOrganisationPage.openWorkflowPage(path);
        await expect(page).toHaveURL(new RegExp(`/register-org-new/${path}$`));
        await expect(page.getByRole('heading', { level: 1, name: heading, exact: true })).toBeVisible();
        const expected = heading.replace(/[?]/g, '\\?');
        await recordAccessibilityCheck(testInfo, path, 'ATCE-16', 'title starts with H1', () =>
          expect.soft(page).toHaveTitle(new RegExp(`^${expected}(?:\\s|$)`), { timeout: 3000 })
        );
        titles.push({ path, title: (await page.title()).trim() });
      }
      for (const { path, title } of titles) {
        await recordAccessibilityCheck(testInfo, path, 'ATCE-16', 'distinct title', () => {
          expect.soft(titles.filter((entry) => entry.title === title), `ATCE-16: ${path} needs a distinct title`).toHaveLength(1);
        });
      }
      await auditRegistrationState(page, testInfo, 'registration title transitions');
    }
  );

  for (const registerOrganisationPageRoute of registerOrganisationPages) {
    test(
      `${registerOrganisationPageRoute.name} route has no automatically detectable accessibility violations`,
      { tag: ['@e2e', '@a11y', '@registration'] },
      async ({ page, registerOrganisationPage }, testInfo) => {
        await registerOrganisationPage.openWorkflowPage(registerOrganisationPageRoute.path);

        await expect(page).toHaveURL(new RegExp(`/register-org-new/${registerOrganisationPageRoute.path}$`));
        await expect(page.locator(registerOrganisationPageRoute.component)).toBeVisible();
        await auditRegistrationState(page, testInfo, `${registerOrganisationPageRoute.name} route`);
      }
    );
  }

  for (const validationState of registerOrganisationValidationStates) {
    test(
      `${validationState.name} error state has no automatically detectable accessibility violations`,
      { tag: ['@e2e', '@a11y', '@registration', '@validation'] },
      async ({ page, registerOrganisationPage }, testInfo) => {
        await registerOrganisationPage.openWorkflowPage(validationState.path);
        await expect(page).toHaveURL(new RegExp(`/register-org-new/${validationState.path}$`));
        await expect(page.locator(validationState.component)).toBeVisible();

        if (validationState.prepare) {
          await validationState.prepare(registerOrganisationPage);
        } else {
          const continueButton = page.getByRole('button', { name: 'Continue' });
          await continueButton.focus();
          await page.keyboard.press('Enter');
          await expect(page.getByRole('alert')).toBeVisible();
        }

        await expect(page.locator(validationState.component)).toBeVisible();
        await expect(page.getByRole('alert')).toBeVisible();
        await recordAccessibilityCheck(testInfo, `${validationState.name} error state`, 'ATCE-16', 'error title prefix', () =>
          expect.soft(page).toHaveTitle(/^Error:\s*\S/, { timeout: 3000 })
        );
        const errorSummary = page.locator('#errorSummary');
        await expect.soft(errorSummary, 'ATCE-3: invalid submission focuses the error summary').toBeFocused({ timeout: 3000 });
        for (const expectedError of validationState.expectedErrors) {
          await expect(registerOrganisationPage.validationSummaryError(expectedError)).toBeVisible();
          await expect.soft(
            errorSummary.getByRole('link', { name: expectedError, exact: true }),
            'ATCE-3: summary error has a visible link'
          ).toBeVisible({ timeout: 3000 });
        }
        const firstErrorLink = errorSummary.getByRole('link').first();
        if ((await firstErrorLink.isVisible()) && await errorSummary.evaluate((element) => element === document.activeElement)) {
          const targetId = await firstErrorLink.evaluate((link) => {
            if (!(link instanceof HTMLAnchorElement)) {
              return null;
            }
            const targetUrl = new URL(link.href);
            const currentUrl = new URL(location.href);
            if (targetUrl.origin !== currentUrl.origin || targetUrl.pathname !== currentUrl.pathname || targetUrl.search !== currentUrl.search) {
              return null;
            }
            try {
              return decodeURIComponent(targetUrl.hash.slice(1));
            } catch {
              return null;
            }
          });
          const expectedTarget = validationState.expectedFocusTargets?.[0];
          expect.soft(targetId, 'ATCE-3: the first summary link has a same-page target').toBeTruthy();
          if (expectedTarget) {
            expect.soft(targetId, 'ATCE-3: the first summary link targets the expected invalid field').toBe(expectedTarget.replace(/^#/, ''));
          }
          await page.keyboard.press('Tab');
          await expect.soft(firstErrorLink, 'ATCE-3: Tab reaches the summary link').toBeFocused({ timeout: 3000 });
          if (targetId && await firstErrorLink.evaluate((element) => element === document.activeElement)) {
            await page.keyboard.press('Enter');
            await expect.configure({ soft: true }).poll(() => page.evaluate((id) => Boolean(
              document.activeElement && document.getElementById(id)?.contains(document.activeElement)
            ), expectedTarget ? expectedTarget.replace(/^#/, '') : targetId), { message: 'ATCE-3: Enter focuses the invalid field or a control in its group', timeout: 3000 }).toBe(true);
          }
        }
        await auditRegistrationState(page, testInfo, `${validationState.name} error state`);
      }
    );
  }

  test('correcting an invalid Companies House number lets registration continue', { tag: ['@registration', '@validation'] }, async ({ page, registerOrganisationPage }, testInfo) => {
    await registerOrganisationPage.openWorkflowPage('company-house-details');
    await registerOrganisationPage.organisationNameInput.fill('Playwright A11y Organisation');
    await registerOrganisationPage.companyHouseNumberInput.fill('ABC');

    const continueButton = page.getByRole('button', { name: 'Continue', exact: true });
    await continueButton.press('Enter');
    await expect(registerOrganisationPage.validationSummaryError('Enter a valid Companies House number')).toBeVisible();

    await registerOrganisationPage.companyHouseNumberInput.fill('12345678');
    await continueButton.press('Enter');
    await expect(page).toHaveURL(/\/register-org-new\/registered-address\/external$/);
    await expect(page.locator('app-registered-address')).toBeVisible();
    await expect(page.locator('#errorSummary')).toBeHidden();
    await auditAccessibilityPage(page, testInfo, {
      defaultEngines: accessibilityEngines,
      feature: 'Register Organisation',
      pageState: 'corrected Companies House number registration',
      strict: false
    });
  });

  test('keyboard activates registration confirmation and start controls', async ({ page, registerOrganisationPage }, testInfo) => {
    await registerOrganisationPage.openWorkflowPage('register');
    await registerOrganisationPage.confirmedOrganisationAccountCheckbox.focus();
    await page.keyboard.press('Space');
    await expect(registerOrganisationPage.confirmedOrganisationAccountCheckbox).toBeChecked();

    const startButton = page.getByRole('button', { name: 'Start' });
    await startButton.focus();
    await page.keyboard.press('Enter');
    const nextRoute = /\/register-org-new\/organisation-type$/;
    await recordAccessibilityCheck(testInfo, 'Before registration starts', 'ATCE-15', 'Enter opens organisation type', () =>
      expect.soft(page).toHaveURL(nextRoute, { timeout: 3000 })
    );
    if (await startButton.isVisible() && /\/register-org-new\/register$/.test(page.url())) {
      await startButton.click();
    }
    await expect(page).toHaveURL(nextRoute);
    await expect(registerOrganisationPage.solicitorOrganisationTypeRadio).toBeVisible();
    await auditRegistrationState(page, testInfo, 'keyboard confirmation and start controls');
  });

  test('keyboard skip link moves focus to the registration form', async ({ page, registerOrganisationPage }, testInfo) => {
    await registerOrganisationPage.openWorkflowPage('company-house-details');
    await expect(registerOrganisationPage.organisationNameInput).toBeVisible();
    await page.keyboard.press('Tab');

    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await recordAccessibilityCheck(testInfo, 'Company House details', 'ATCE-7', 'skip link moves keyboard focus', async () => {
      const focused = page.locator(':focus');
      await expect.soft(skipLink).toBeFocused({ timeout: 3000 });
      if (!(await skipLink.and(focused).count())) {
        return;
      }
      await page.keyboard.press('Enter');
      await expect.soft(page.getByRole('main')).toBeFocused({ timeout: 3000 });
      await page.keyboard.press('Tab');
      await expect.soft(page.getByRole('button', { name: 'Back', exact: true })).toBeFocused({ timeout: 3000 });
      await page.keyboard.press('Tab');
      await expect.soft(page.getByRole('link', { name: 'company information register' })).toBeFocused({ timeout: 3000 });
      await page.keyboard.press('Tab');
      await expect.soft(registerOrganisationPage.organisationNameInput).toBeFocused({ timeout: 3000 });
      if (!(await registerOrganisationPage.organisationNameInput.and(focused).count())) {
        return;
      }
      await page.keyboard.type('Keyboard entered organisation');
      await expect.soft(registerOrganisationPage.organisationNameInput).toHaveValue('Keyboard entered organisation');
    });
    await auditRegistrationState(page, testInfo, 'keyboard skip-link navigation');
  });

  for (const interactiveState of registerOrganisationInteractiveStates) {
    test(
      `${interactiveState.name} interactive state has no automatically detectable accessibility violations`,
      { tag: ['@e2e', '@a11y', '@registration'] },
      async ({ page, registerOrganisationPage }, testInfo) => {
        await registerOrganisationPage.openWorkflowPage(interactiveState.path);
        await expect(page).toHaveURL(new RegExp(`/register-org-new/${interactiveState.path}$`));
        await expect(page.locator(interactiveState.component)).toBeVisible();

        await interactiveState.prepare(registerOrganisationPage);

        await expect(page.locator(interactiveState.component)).toBeVisible();
        for (const expectedSelector of interactiveState.expectedSelectors) {
          await expect(page.locator(expectedSelector)).toBeVisible();
        }
        await auditRegistrationState(page, testInfo, `${interactiveState.name} interactive state`);
      }
    );
  }

  for (const journeyState of registerOrganisationJourneyStates) {
    test(
      `${journeyState.name} state has no automatically detectable accessibility violations`,
      { tag: ['@e2e', '@a11y', '@registration'] },
      async ({ page, registerOrganisationPage }, testInfo) => {
        await journeyState.prepare(registerOrganisationPage);

        await expect(page).toHaveURL(/\/register-org-new\/check-your-answers$/);
        await expect(registerOrganisationPage.checkYourAnswersHeading).toBeVisible();
        for (const expectedSelector of journeyState.expectedSelectors) {
          await expect(page.locator(expectedSelector)).toBeVisible();
        }
        for (const expectedError of journeyState.expectedErrors ?? []) {
          await expect(registerOrganisationPage.validationSummaryError(expectedError)).toBeVisible();
        }
        await auditRegistrationState(page, testInfo, `${journeyState.name} journey state`);
      }
    );
  }
});
