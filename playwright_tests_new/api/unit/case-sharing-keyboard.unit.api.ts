import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { tabToCaseSelection } from '../../integration/helpers/caseSharingKeyboard';

test.describe('Case selection keyboard traversal', { tag: '@svc-internal' }, () => {
  test('reaches a normal checkbox and rejects one removed from the Tab order', async ({ page }) => {
    await page.setContent('<button>Start</button><label><input type="checkbox">Select case</label>');
    const checkbox = page.getByRole('checkbox', { name: 'Select case' });
    await page.getByRole('button', { name: 'Start' }).click();
    await tabToCaseSelection(page, checkbox);
    await expect(checkbox).toBeFocused();
    await page.keyboard.press('Space');
    await expect(checkbox).toBeChecked();

    await checkbox.evaluate((element) => element.setAttribute('tabindex', '-1'));
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(tabToCaseSelection(page, checkbox)).rejects.toThrow('not reachable');
    await expect(checkbox).not.toBeFocused();
  });

  for (const reachableAt of [2, 40, null]) {
    test(`handles a checkbox reachable at ${reachableAt ?? 'no'} Tab stops`, async () => {
      let tabs = 0;
      const tabKey = reachableAt === 40 ? 'Alt+Tab' : 'Tab';
      const page = {
        keyboard: {
          press: async (key: string) => {
            expect(key).toBe(tabKey);
            tabs++;
          }
        }
      } as unknown as Page;
      const checkbox = { evaluate: async () => tabs === reachableAt } as unknown as Locator;

      if (reachableAt === null) {
        await expect(tabToCaseSelection(page, checkbox, tabKey)).rejects.toThrow('not reachable');
        expect(tabs).toBe(40);
      } else {
        await tabToCaseSelection(page, checkbox, tabKey);
        expect(tabs).toBe(reachableAt);
      }
    });
  }
});
