import * as assert from 'assert';
import { execFileSync } from 'child_process';
import * as nodeProcess from 'process';

describe('environments', () => {
  it('should create the configuration for the given environment', () => {
    const resultTag = '__CONFIG_RESULT__:';
    const childScript = [
      'const originalLog = console.log;',
      'console.log = () => undefined;',
      'let value;',
      'try { const configuration = require("./lib/config"); value = { configEnv: configuration.configEnv, appInsightsConnectionString: configuration.config.appInsightsConnectionString }; }',
      'finally { console.log = originalLog; }',
      `process.stdout.write(${JSON.stringify(resultTag)} + JSON.stringify(value));`
    ].join(' ');
    const output = execFileSync(nodeProcess.execPath, ['-r', 'ts-node/register', '-e', childScript], {
      cwd: nodeProcess.cwd(),
      env: {
        ...nodeProcess.env,
        PUI_ENV: 'mock',
        APPINSIGHTS_CONNECTION_STRING: 'abc123'
      },
      encoding: 'utf8'
    });

    const resultLine = output.split(/\r?\n/).find((line) => line.startsWith(resultTag));
    assert.ok(resultLine, 'child process should emit a tagged configuration result');
    assert.deepEqual(JSON.parse(resultLine.slice(resultTag.length)), {
      configEnv: 'mock',
      appInsightsConnectionString: 'abc123'
    });
  });
});
