const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { ensurePactBinary, mockServiceName } = require('../ensure-pact-binary.cjs');

function writeLauncher(binaryPath, exitCode = 0) {
  const content = process.platform === 'win32' ? `@echo off\r\nexit /b ${exitCode}\r\n` : `#!/bin/sh\nexit ${exitCode}\n`;
  fs.writeFileSync(binaryPath, content, { mode: 0o755 });
}

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pact-binary-'));
  return {
    root,
    binaryPath: path.join(root, process.platform === 'win32' ? 'pact-mock-service.bat' : 'pact-mock-service'),
    archivePath: path.join(root, 'pact.tar.gz'),
    extractedPath: path.join(root, 'linux-x64'),
    cleanup: () => fs.rmSync(root, { recursive: true, force: true }),
  };
}

test('keeps a present executable and does not reinstall', () => {
  const files = fixture();
  try {
    writeLauncher(files.binaryPath);
    let installs = 0;
    ensurePactBinary({
      ...files,
      install: () => {
        installs++;
        return { status: 0 };
      },
    });
    assert.equal(installs, 0);
  } finally {
    files.cleanup();
  }
});

test('clears stale artifacts and reinstalls a missing executable', () => {
  const files = fixture();
  try {
    fs.writeFileSync(files.archivePath, 'corrupt archive');
    fs.mkdirSync(files.extractedPath);
    let installs = 0;
    ensurePactBinary({
      ...files,
      install: () => {
        installs++;
        assert.equal(fs.existsSync(files.archivePath), false);
        assert.equal(fs.existsSync(files.extractedPath), false);
        fs.mkdirSync(path.dirname(files.binaryPath), { recursive: true });
        writeLauncher(files.binaryPath);
        return { status: 0 };
      },
    });
    assert.equal(installs, 1);
    assert.equal(fs.existsSync(files.binaryPath), true);
  } finally {
    files.cleanup();
  }
});

test('stops when installer fails', () => {
  const files = fixture();
  try {
    assert.throws(() => ensurePactBinary({ ...files, install: () => ({ status: 1 }) }), /installer failed with status 1/);
  } finally {
    files.cleanup();
  }
});

test('repairs a launcher that has execute permission but cannot run', () => {
  const files = fixture();
  try {
    writeLauncher(files.binaryPath, 1);
    let installs = 0;
    ensurePactBinary({
      ...files,
      install: () => {
        installs++;
        writeLauncher(files.binaryPath);
        return { status: 0 };
      },
    });
    assert.equal(installs, 1);
  } finally {
    files.cleanup();
  }
});

test('stops when reinstall leaves an unusable launcher', () => {
  const files = fixture();
  try {
    assert.throws(
      () => ensurePactBinary({ ...files, install: () => {
        writeLauncher(files.binaryPath, 1);
        return { status: 0 };
      } }),
      /did not create a usable launcher/
    );
  } finally {
    files.cleanup();
  }
});

test('uses the Pact Node Windows launcher name', () => {
  assert.equal(mockServiceName('win32'), 'pact-mock-service.bat');
  assert.equal(mockServiceName('linux'), 'pact-mock-service');
});
