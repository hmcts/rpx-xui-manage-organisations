# CME-1197 validation

## Browser and API checks

GitHub reports that Jenkins runs 14 and 15 passed preview smoke, API functional, Playwright integration, and Playwright E2E checks. [Run 14](https://build.hmcts.net/job/HMCTS_j_to_z/job/rpx-xui-manage-organisations/job/PR-1819/14/display/redirect?page=tests) · [Run 15](https://build.hmcts.net/job/HMCTS_j_to_z/job/rpx-xui-manage-organisations/job/PR-1819/15/display/redirect?page=tests)

Local review checks used Node.js 24.22.3 from `.nvmrc` and Yarn 4.9.2. The Angular suite passed 1,253 tests with 14 skipped. The API unit suite passed 176 tests with six pending. The production application and API builds, the production `gov-ui` build, lint, the Angular spec type check, and the immutable install also passed.

## HMCTS header comparison

The Sass upgrade changes where the compiler emits the header's 25px declaration relative to the media queries in `govuk-font`. The compatibility rule restores the line heights produced by the previous compiler. [Sass declaration ordering](https://sass-lang.com/documentation/breaking-changes/mixed-decls/)

Chrome rendered the registration header with identical markup and assets for each comparison. The before captures used the line-height rules compiled from the base branch with Sass 1.90.0. The after captures used the built application's Sass 1.108.2 output. Each before-and-after pair matched pixel for pixel.

| View | Width | Before | After | Upgraded Sass without the rule |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 1440px | 30px | 30px | 25px |
| Tablet | 768px | 30px | 30px | 25px |
| Print media | 800px | 27.6px | 27.6px | 25px |

[Desktop, tablet, and print screenshots](hmcts-header-comparison.png)

## Accessibility evidence

The Playwright accessibility specs ran in Chrome against a local production build with mocked registration and configuration responses. [Registration scenarios](../../playwright_tests_new/E2E/test/accessibility/register-organisation.a11y.spec.ts) · [Service page scenarios](../../playwright_tests_new/E2E/test/accessibility/servicePages.a11y.spec.ts)

| Scope | Passed | Failed or timed out |
| --- | ---: | ---: |
| Registration | 1 | 46 |
| Service pages | 9 | 1 |

All 46 failing registration scenarios reported horizontal overflow at 320 CSS pixels. The 900px minimum width on the content wrapper is present on the base branch. The run also recorded failures for registration page titles, error summary focus and links, and keyboard navigation. The terms and conditions service page redirected to the other-organisation terms page before the scan. The cookie policy and sitemap scenarios both completed.

The 56 completed scans recorded three states with axe findings, covering contrast, link styling and accessible names. The WAVE-like and screen-reader-like checks recorded findings in all 56 scanned states, including page titles, landmark names, headings, links that open a new context, the skip link, and error descriptions. The non-colour cue check recorded zero findings. These results leave AC5 open.

To reproduce the scans, serve the production browser build locally with an SPA fallback and run the two specs with the local server URL.

```sh
TEST_URL=http://127.0.0.1:43219 PLAYWRIGHT_INCLUDE_A11Y=true \
  yarn playwright test -c playwright.e2e.config.ts \
  --reporter=line,html servicePages.a11y.spec.ts register-organisation.a11y.spec.ts
```
