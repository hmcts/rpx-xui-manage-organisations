const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { ensurePactBinary } = require('../ensure-pact-binary.cjs');

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pact-binary-'));
  return {
    root,
    binaryPath: path.join(root, 'pact-mock-service'),
    archivePath: path.join(root, 'pact.tar.gz'),
    extractedPath: path.join(root, 'linux-x64'),
    cleanup: () => fs.rmSync(root, { recursive: true, force: true }),
  };
}

test('keeps a present executable and does not reinstall', () => {
  const files = fixture();
  try {
    fs.writeFileSync(files.binaryPath, 'binary', { mode: 0o755 });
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
        fs.writeFileSync(files.binaryPath, 'binary', { mode: 0o755 });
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
