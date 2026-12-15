# CI analytics evidence

Additive, fail-open helpers that publish the evidence the CI failure analytics harness reads. Nothing here changes test
behaviour or results; every helper swallows its own errors.

| File | What it does |
| --- | --- |
| `phase.ts` | `setPhase(testInfo, 'auth' \| 'setup' \| 'test' \| 'teardown' \| 'runner')` keeps exactly one `phase` annotation per result. Wired into the `signedInPage` fixture and the `apiClient` / `apiClientFor` fixtures (`auth`). |
| `serviceFailure.ts` | Attaches a `service-failure` JSON record (`service`, `method`, `url_path`, `status`, `duration_ms`): path only, long numeric or UUID segments masked, at most 5 per test. `listenForBrowserServiceFailures` is wired as the auto fixture `analyticsServiceFailures` in `E2E/fixtures.ts`; the API fixtures attach records for failed tests from `apiLogs`. `recordServiceFailure` is used by `api/utils/api-auth.ts`, which runs outside a test, and logs one `[service-failure]` line. |
| `testLedger.cjs` and `../reporters/test-ledger.reporter.cjs` | One NDJSON line per test attempt, passes and skips included, in `ci-evidence/test-ledger.ndjson` beside `playwright.json`. Registered for every Playwright config through `resolveReporters` in `playwright-reporting.ts`. Capped at 8 MB (`PW_TEST_LEDGER_MAX_BYTES`); disable with `PW_TEST_LEDGER=false`. |
| `buildSummary.cjs` and `scripts/write-build-summary.cjs` | Writes `build-summary.json` (job, build number, commit, lane, stages, expected suites with `evidence_present`). Called from `Jenkinsfile_CNP` and `Jenkinsfile_nightly` and archived. Always exits 0. |

Integration fixtures are not wired for service failures because their backend responses are mocked.

Unit tests: `playwright_tests_new/api/unit/analytics-*.unit.api.ts`.
