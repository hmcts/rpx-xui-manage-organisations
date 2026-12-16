const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function mockServiceName(platform) {
  return platform === 'win32' ? 'pact-mock-service.bat' : 'pact-mock-service';
}

function isUsableBinary(binaryPath) {
  try {
    if (!fs.statSync(binaryPath).isFile()) {
      return false;
    }
    fs.accessSync(binaryPath, fs.constants.X_OK);
    const result = spawnSync(binaryPath, ['version'], { shell: process.platform === 'win32', stdio: 'ignore', timeout: 5000 });
    return result.status === 0;
  } catch {
    return false;
  }
}

function ensurePactBinary({ binaryPath, archivePath, extractedPath, install }) {
  if (isUsableBinary(binaryPath)) {
    return;
  }

  console.warn(`Pact mock service is unavailable at ${binaryPath}; repairing its standalone install.`);
  fs.rmSync(archivePath, { force: true });
  fs.rmSync(extractedPath, { force: true, recursive: true });

  const installResult = install();
  if (installResult.status !== 0) {
    throw new Error(`Pact standalone installer failed with status ${installResult.status ?? 'unknown'}.`);
  }
  if (!isUsableBinary(binaryPath)) {
    throw new Error(`Pact standalone installer completed but did not create a usable launcher at ${binaryPath}.`);
  }
}

function ensureInstalledPactBinary() {
  const installPath = require.resolve('@pact-foundation/pact-node/standalone/install');
  const packageRoot = path.resolve(path.dirname(installPath), '..');
  const installerPath = path.join(packageRoot, 'postinstall.js');
  const installer = require(installPath);
  const entry = installer.getBinaryEntry(process.platform, process.arch);
  const standaloneDir = path.dirname(installPath);
  const executable = mockServiceName(process.platform);
  const binaryPath = path.join(standaloneDir, entry.folderName, 'pact', 'bin', executable);
  const archivePath = path.join(standaloneDir, entry.binary);
  const extractedPath = path.join(standaloneDir, entry.folderName);

  ensurePactBinary({
    binaryPath,
    archivePath,
    extractedPath,
    install: () => spawnSync(process.execPath, [installerPath], { cwd: packageRoot, stdio: 'inherit' }),
  });
}

if (require.main === module) {
  try {
    ensureInstalledPactBinary();
  } catch (error) {
    console.error(`Unable to prepare Pact mock service: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { ensurePactBinary, mockServiceName };
