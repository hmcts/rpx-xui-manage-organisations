import { expect, test } from '@playwright/test';
import { findNonColourCueViolations } from '../../E2E/utils/accessibility/nonColourCueAccessibility';

test.describe('non-colour status cue accessibility', { tag: '@svc-internal' }, () => {
  test('flags visible status cues without visible text', () => {
    expect(
      findNonColourCueViolations([
        {
          selector: '.user-status--suspended',
          text: ''
        }
      ])
    ).toEqual(['.user-status--suspended has no visible text cue']);
  });

  test('accepts status cues with visible text', () => {
    expect(
      findNonColourCueViolations([
        { selector: '.govuk-tag', text: 'Active' },
        { selector: '.status-label', text: 'Suspended' }
      ])
    ).toEqual([]);
  });
});
