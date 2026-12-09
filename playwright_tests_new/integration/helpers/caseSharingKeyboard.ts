import type { Locator, Page } from '@playwright/test';

export async function tabToCaseSelection(page: Page, checkbox: Locator, tabKey = 'Tab'): Promise<void> {
  // Bound traversal to one generous page of controls so an unreachable checkbox fails.
  for (let stop = 0; stop < 40; stop++) {
    await page.keyboard.press(tabKey);
    if (await checkbox.evaluate((element) => element === document.activeElement)) {
      return;
    }
  }
  throw new Error('Case selection checkbox was not reachable within 40 Tab stops');
}
