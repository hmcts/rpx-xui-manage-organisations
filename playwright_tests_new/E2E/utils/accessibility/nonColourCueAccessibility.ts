import type { Page } from '@playwright/test';

export type NonColourCue = {
  selector: string;
  text: string;
};

export function findNonColourCueViolations(cues: readonly NonColourCue[]): string[] {
  return cues
    .filter((cue) => !cue.text.trim())
    .map((cue) => `${cue.selector} has no visible text cue`);
}

export async function collectNonColourCueViolations(page: Page): Promise<string[]> {
  const cues = await page.evaluate<NonColourCue[]>(() => {
    const selectors = ['.govuk-tag', '[class*="status" i]'];
    const elements = Array.from(new Set(selectors.flatMap((selector) => Array.from(document.querySelectorAll(selector)))));
    const visible = (element: Element): element is HTMLElement => {
      if (!(element instanceof HTMLElement) || element.hidden || element.getAttribute('aria-hidden') === 'true') {
        return false;
      }
      const style = window.getComputedStyle(element);
      return style.display !== 'none' && style.visibility !== 'hidden' && element.getClientRects().length > 0;
    };
    return elements.filter(visible).map((element) => {
      const id = element.getAttribute('id');
      const className = typeof element.className === 'string' ? element.className.trim().split(/\s+/)[0] : '';
      const selector = id ? `#${id}` : className ? `.${className}` : element.tagName.toLowerCase();
      return {
        selector,
        text: element.innerText.replace(/\s+/g, ' ').trim()
      };
    });
  });

  return findNonColourCueViolations(cues);
}
