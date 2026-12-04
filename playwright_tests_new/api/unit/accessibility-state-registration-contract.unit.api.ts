import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { expect, test } from '@playwright/test';

// This AST contract proves source registration includes a shared audit call in each test callback.
// It cannot prove that the callback executes or that the page passes its runtime audit.
const accessibilityTestRoots = [
  'playwright_tests_new/E2E/test/accessibility',
  'playwright_tests_new/integration/test/accessibility'
];

const auditCallNames = new Set([
  'auditAccessibilityPage',
  'auditManageOrganisationPage',
  'auditRegistrationState',
  'expectWaveLikeAccessibility'
]);

function isAccessibilityAuditCall(node: ts.Node): boolean {
  if (!ts.isCallExpression(node)) {
    return false;
  }

  if (ts.isIdentifier(node.expression) && auditCallNames.has(node.expression.text)) {
    return true;
  }

  return ts.isPropertyAccessExpression(node.expression) && node.expression.getText() === 'axeUtils.audit';
}

function containsAccessibilityAudit(node: ts.Node): boolean {
  if (isAccessibilityAuditCall(node)) {
    return true;
  }

  return node.getChildren().some(containsAccessibilityAudit);
}

function isRegisteredTestCall(node: ts.CallExpression): boolean {
  if (ts.isIdentifier(node.expression)) {
    return node.expression.text === 'test';
  }

  return (
    ts.isPropertyAccessExpression(node.expression) &&
    ts.isIdentifier(node.expression.expression) &&
    node.expression.expression.text === 'test' &&
    ['only', 'skip', 'fixme', 'fail'].includes(node.expression.name.text)
  );
}

function registeredTestsMissingAccessibilityAudit(sourceText: string, fileName: string): string[] {
  const sourceFile = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest, true);
  const missingAuditTitles: string[] = [];

  const visit = (node: ts.Node): void => {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      ts.isIdentifier(node.expression.expression) &&
      node.expression.expression.text === 'test' &&
      ['skip', 'fixme'].includes(node.expression.name.text) &&
      (node.arguments[0]?.kind === ts.SyntaxKind.TrueKeyword ||
        node.arguments.some((arg) => ts.isArrowFunction(arg) || ts.isFunctionExpression(arg)))
    ) {
      missingAuditTitles.push(node.arguments[0]?.getText(sourceFile) ?? '<unconditional skip>');
      return;
    }
    if (
      ts.isCallExpression(node) &&
      isRegisteredTestCall(node)
    ) {
      const callback = node.arguments.find((argument) => ts.isArrowFunction(argument) || ts.isFunctionExpression(argument));
      if (callback && !containsAccessibilityAudit(callback.body)) {
        missingAuditTitles.push(node.arguments[0]?.getText(sourceFile) ?? '<untitled test>');
      }
    }

    node.forEachChild(visit);
  };

  visit(sourceFile);
  return missingAuditTitles;
}

function accessibilitySpecFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return accessibilitySpecFiles(entryPath);
    }
    return /\.a11y\.spec\.ts$|\.wave-a11y\.spec\.ts$/.test(entry.name) ? [entryPath] : [];
  });
}

test.describe('accessibility journey registration contract', { tag: '@svc-internal' }, () => {
  test('detects a registered test that omits the shared accessibility checks', () => {
    const missing = registeredTestsMissingAccessibilityAudit(
      'test(\'new state\', async ({ page }) => { await expect(page).toBeVisible(); });',
      'new-accessibility.spec.ts'
    );

    expect(missing).toEqual(['\'new state\'']);
  });

  test('test.skip registrations without audit calls fail the guard', () => {
    const skippedRegistration = ['test', '.', 'skip'].join('');
    const missing = registeredTestsMissingAccessibilityAudit(
      `${skippedRegistration}('new skipped state', async ({ page }) => { await expect(page).toBeVisible(); });`,
      'new-accessibility.spec.ts'
    );

    expect(missing).toEqual(['\'new skipped state\'']);
  });

  test('every registered accessibility journey state contains a shared audit call', () => {
    const missing = accessibilityTestRoots.flatMap((root) =>
      accessibilitySpecFiles(path.join(process.cwd(), root)).flatMap((fileName) =>
        registeredTestsMissingAccessibilityAudit(fs.readFileSync(fileName, 'utf8'), fileName).map(
          (testTitle) => `${path.relative(process.cwd(), fileName)}: ${testTitle}`
        )
      )
    );

    expect(missing, 'Every registered accessibility callback must contain a shared audit call; this source check does not prove runtime execution').toEqual([]);
  });

  test('an unconditional skip cannot satisfy the guard even when the callback contains an audit', () => {
    const skippedRegistration = ['test', 'skip'].join('.');
    expect(registeredTestsMissingAccessibilityAudit(
      `${skippedRegistration}('disabled state', async () => { await auditAccessibilityPage(); }); ${skippedRegistration}(true);`,
      'disabled.a11y.spec.ts'
    )).toEqual(['\'disabled state\'', 'true']);
  });
});
