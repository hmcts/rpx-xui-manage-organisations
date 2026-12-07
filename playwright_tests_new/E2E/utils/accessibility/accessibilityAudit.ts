import { attachAtceCoverage } from './atceCoverage';
import type { Page, TestInfo } from '@playwright/test';
import { attachAccessibilityEvidence, runAxeAudit } from './axeEvidence';
import {
  findUnexpectedAxeViolations,
  summarizeAxeViolations,
  type AxeViolationSummary,
  type KnownAxeViolation
} from './axeKnownViolations';
import { escapeAttribute, escapeHtml, sanitiseFileName } from './accessibilityEvidencePublisher';
import {
  attachAccessibilityPageSummaryEvidence,
  attachScreenReaderLikeAccessibilityEvidence,
  collectScreenReaderLikeAccessibilityViolations
} from './screenReaderLikeAccessibility';
import { attachWaveLikeAccessibilityEvidence, collectWaveLikeAccessibilityViolations } from './waveLikeAccessibility';
import { collectNonColourCueViolations } from './nonColourCueAccessibility';

export type AccessibilityEngine = 'axe' | 'wave-like' | 'screen-reader';

export interface AccessibilityAuditOptions {
  defaultEngines: AccessibilityEngine[];
  feature: string;
  pageState: string;
  axeKnownViolations?: KnownAxeViolation[];
  strict?: boolean;
}

type EngineOutcome = {
  engine: AccessibilityEngine | 'non-colour-cues';
  status: 'passed' | 'issues-found' | 'error';
  issueCount: number;
  knownIssueCount?: number;
  unexpectedIssueCount?: number;
  message?: string;
  evidenceFiles?: string[];
  rules: string[];
};

const engineAliases: Record<string, AccessibilityEngine> = {
  axe: 'axe',
  ax: 'axe',
  'wave-like': 'wave-like',
  wave: 'wave-like',
  waveLike: 'wave-like',
  'screen-reader': 'screen-reader',
  screenreader: 'screen-reader',
  screenReader: 'screen-reader',
  sr: 'screen-reader',
  jaws: 'screen-reader',
  nvda: 'screen-reader'
};

export function resolveAccessibilityEngines(defaultEngines: AccessibilityEngine[]): AccessibilityEngine[] {
  const rawEngines = process.env.A11Y_ENGINES ?? process.env.PLAYWRIGHT_A11Y_ENGINES;
  if (!rawEngines?.trim()) {
    return defaultEngines;
  }

  const requested = rawEngines
    .split(',')
    .map((engine) => engine.trim())
    .filter(Boolean);

  if (requested.includes('all')) {
    return defaultEngines;
  }

  const unknownEngines = requested.filter((engine) => !engineAliases[engine]);
  if (unknownEngines.length > 0) {
    throw new Error(
      `Unsupported accessibility engine(s): ${Array.from(new Set(unknownEngines)).join(', ')}. ` +
        `Supported values: all, ${Object.keys(engineAliases).join(', ')}.`
    );
  }

  const supportedEngines = new Set(defaultEngines);
  const resolvedEngines = Array.from(
    new Set(
      requested
        .map((engine) => engineAliases[engine])
        .filter((engine): engine is AccessibilityEngine => Boolean(engine) && supportedEngines.has(engine))
    )
  );
  if (resolvedEngines.length === 0) {
    throw new Error(
      `No requested accessibility engine is enabled for this test. Requested: ${requested.join(', ')}; ` +
        `enabled defaults: ${defaultEngines.join(', ') || 'none'}.`
    );
  }
  return resolvedEngines;
}

export function isAccessibilityStrictMode(): boolean {
  return ['1', 'true', 'yes', 'on'].includes((process.env.A11Y_STRICT ?? '').trim().toLowerCase());
}

export async function auditAccessibilityPage(page: Page, testInfo: TestInfo, options: AccessibilityAuditOptions): Promise<void> {
  const engines = [...new Set([...resolveAccessibilityEngines(options.defaultEngines), ...options.defaultEngines])];
  const strict = options.strict ?? isAccessibilityStrictMode();
  const outcomes: EngineOutcome[] = [];
  try {
    const violations = await collectNonColourCueViolations(page);
    if (violations.length > 0) {
      await testInfo.attach('non-colour-cue-accessibility.json', {
        body: JSON.stringify(violations, null, 2),
        contentType: 'application/json'
      });
    }
    outcomes.push({
      engine: 'non-colour-cues',
      status: violations.length > 0 ? 'issues-found' : 'passed',
      issueCount: violations.length,
      unexpectedIssueCount: violations.length,
      rules: violations.length > 0 ? ['visible-status-cue-without-text'] : [],
      ...(violations.length > 0 ? { message: violations.join('; ') } : {})
    });
  } catch {
    outcomes.push({ engine: 'non-colour-cues', status: 'error', issueCount: 0, rules: [] });
  }

  for (const [engine, run] of [
    ['axe', runAxeEngine],
    ['wave-like', runWaveLikeEngine],
    ['screen-reader', runScreenReaderLikeEngine]
  ] as const) {
    if (!engines.includes(engine)) {
      continue;
    }
    try {
      outcomes.push(await run(page, testInfo, options));
    } catch {
      outcomes.push({
        engine,
        status: 'error',
        issueCount: 0,
        unexpectedIssueCount: 0,
        rules: [],
        message: `${engine} accessibility audit or evidence collection failed.`
      });
    }
  }

  await attachAtceCoverage(testInfo, `${options.feature} / ${options.pageState}`, outcomes);

  await attachAccessibilityAuditSummary(testInfo, {
    feature: options.feature,
    pageState: options.pageState,
    strict,
    url: page.url(),
    outcomes
  });
  await attachAccessibilityPageSummaryEvidence(page, testInfo, {
    feature: options.feature,
    pageState: options.pageState,
    strict,
    url: page.url(),
    outcomes
  });

  const failedEngines = outcomes.filter(({ status }) => status === 'error').map(({ engine }) => engine);
  if (failedEngines.length > 0) {
    throw new Error(`Accessibility audit incomplete for ${options.feature}: ${options.pageState}. Failed checks: ${failedEngines.join(', ')}.`);
  }
  testInfo.annotations?.push({ type: 'accessibility-state-audit', description: options.pageState });
  const unexpectedIssues = outcomes.filter((outcome) => (outcome.unexpectedIssueCount ?? outcome.issueCount) > 0);
  if (unexpectedIssues.length > 0 && strict) {
    throw new Error(
      [
        `Accessibility issue(s) found for ${options.feature}: ${options.pageState}.`,
        strict
          ? 'A11Y_STRICT is enabled, so the test and wrapper command are blocking.'
          : 'A11Y_STRICT is disabled, so the findings remain in the report and the accessibility wrapper keeps Jenkins non-blocking.',
        `Current URL: ${page.url()}`,
        JSON.stringify(outcomes, null, 2)
      ].join('\n')
    );
  }
}

async function runAxeEngine(page: Page, testInfo: TestInfo, options: AccessibilityAuditOptions): Promise<EngineOutcome> {
  const results = await runAxeAudit(page);
  await attachAccessibilityEvidence(page, testInfo, results, `${evidencePrefix(options)}-axe`, {
    engine: 'axe',
    feature: options.feature,
    pageState: options.pageState
  });
  const summary = summarizeAxeViolations(results.violations);
  const unexpected = findUnexpectedAxeViolations(summary, options.axeKnownViolations ?? []);
  const knownIssueCount = countKnownAxeIssues(summary, unexpected);

  return {
    engine: 'axe',
    status: unexpected.length > 0 ? 'issues-found' : 'passed',
    issueCount: summary.reduce((count, violation) => count + violation.nodeCount, 0),
    knownIssueCount,
    unexpectedIssueCount: unexpected.reduce((count, violation) => count + violation.nodeCount, 0),
    rules: summary.map((violation) => violation.id)
  };
}

async function runWaveLikeEngine(page: Page, testInfo: TestInfo, options: AccessibilityAuditOptions): Promise<EngineOutcome> {
  const violations = await collectWaveLikeAccessibilityViolations(page);
  await attachWaveLikeAccessibilityEvidence(page, testInfo, violations, `${evidencePrefix(options)}-wave-like`, {
    engine: 'wave-like',
    feature: options.feature,
    pageState: options.pageState
  });

  return {
    engine: 'wave-like',
    status: violations.length > 0 ? 'issues-found' : 'passed',
    issueCount: violations.length,
    unexpectedIssueCount: violations.length,
    rules: Array.from(new Set(violations.map((violation) => violation.rule)))
  };
}

async function runScreenReaderLikeEngine(
  page: Page,
  testInfo: TestInfo,
  options: AccessibilityAuditOptions
): Promise<EngineOutcome> {
  const evidence = await collectScreenReaderLikeAccessibilityViolations(page);
  await attachScreenReaderLikeAccessibilityEvidence(page, testInfo, evidence, `${evidencePrefix(options)}-screen-reader`, {
    engine: 'screen-reader',
    feature: options.feature,
    pageState: options.pageState
  });

  return {
    engine: 'screen-reader',
    status: evidence.violations.length > 0 ? 'issues-found' : 'passed',
    issueCount: evidence.violations.length,
    unexpectedIssueCount: evidence.violations.length,
    rules: Array.from(new Set(evidence.violations.map((violation) => violation.rule)))
  };
}

function countKnownAxeIssues(summary: AxeViolationSummary[], unexpected: AxeViolationSummary[]): number {
  const unexpectedKeys = new Set(unexpected.map((violation) => `${violation.id}|${violation.description}`));
  return summary
    .filter((violation) => !unexpectedKeys.has(`${violation.id}|${violation.description}`))
    .reduce((count, violation) => count + violation.nodeCount, 0);
}

function evidencePrefix(options: AccessibilityAuditOptions): string {
  return `${sanitiseFileName(options.feature)}-${sanitiseFileName(options.pageState)}`.slice(0, 80);
}

async function attachAccessibilityAuditSummary(
  testInfo: TestInfo,
  summary: {
    feature: string;
    pageState: string;
    strict: boolean;
    url: string;
    outcomes: EngineOutcome[];
  }
): Promise<void> {
  await testInfo.attach('accessibility-audit-summary.json', {
    body: JSON.stringify(summary, null, 2),
    contentType: 'application/json'
  });

  await testInfo.attach('accessibility-audit-summary.html', {
    body: buildSummaryHtml(summary),
    contentType: 'text/html'
  });
}

function buildSummaryHtml(summary: {
  feature: string;
  pageState: string;
  strict: boolean;
  url: string;
  outcomes: EngineOutcome[];
}): string {
  const rows = summary.outcomes
    .map((outcome) => {
      const className = outcome.status === 'passed' ? 'passed' : 'issues';
      return `
        <tr class="${className}">
          <td>${escapeHtml(outcome.engine)}</td>
          <td>${escapeHtml(outcome.status)}</td>
          <td>${outcome.issueCount}</td>
          <td>${outcome.knownIssueCount ?? 0}</td>
          <td>${outcome.unexpectedIssueCount ?? outcome.issueCount}</td>
          <td>${escapeHtml(outcome.rules.join(', ') || 'none')}</td>
          <td>${formatEvidenceLinks(outcome.evidenceFiles)}</td>
          <td>${escapeHtml(outcome.message ?? '')}</td>
        </tr>
      `;
    })
    .join('');

  return `
    <html>
      <head>
        <title>Accessibility Audit Summary</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 24px; color: #0b0c0c; }
          .banner { background: #1d70b8; color: #fff; padding: 16px; margin-bottom: 24px; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #b1b4b6; padding: 8px; text-align: left; vertical-align: top; }
          th { background: #f3f2f1; }
          .passed td:first-child { border-left: 6px solid #00703c; }
          .issues td:first-child { border-left: 6px solid #d4351c; }
          code { background: #f3f2f1; padding: 2px 4px; }
        </style>
      </head>
      <body>
        <div class="banner">
          <h1>Accessibility Audit Summary</h1>
          <p>${escapeHtml(summary.feature)} / ${escapeHtml(summary.pageState)}</p>
        </div>
        <p><strong>URL:</strong> <code>${escapeHtml(summary.url)}</code></p>
        <p><strong>Strict mode:</strong> ${summary.strict ? 'on' : 'off'}</p>
        <table>
          <thead>
            <tr>
              <th>Engine</th>
              <th>Status</th>
              <th>Total issues</th>
              <th>Known issues</th>
              <th>Unexpected issues</th>
              <th>Rules</th>
              <th>Evidence</th>
              <th>Message</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </body>
    </html>
  `;
}

function formatEvidenceLinks(fileNames: string[] | undefined): string {
  if (!fileNames || fileNames.length === 0) {
    return '';
  }

  return fileNames
    .map((fileName) => `<a href="./accessibility-evidence/${escapeAttribute(fileName)}">${escapeHtml(fileName)}</a>`)
    .join('<br />');
}
