import { promises as fs } from 'node:fs';

import { ApiClient as PlaywrightApiClient, type ApiLogEntry, createLogger } from '@hmcts/playwright-common';
import { request, test as base, type TestInfo } from '@playwright/test';
import { withPhase } from '../common/analytics/phase';
import { attachServiceFailure, flushPendingServiceFailures } from '../common/analytics/serviceFailure';
import {
  ensureApiStorageState,
  type ManageOrgUserRole,
  resolveApiStorageStatePath,
  resolveBaseUrl,
  xsrfHeadersFromStorageState
} from './utils/api-auth';

export { expect } from '@playwright/test';
export { buildApiAttachment } from '@hmcts/playwright-common';

type ApiFixtures = {
  anonymousClient: PlaywrightApiClient;
  apiClient: PlaywrightApiClient;
  apiClientFor: (role: ManageOrgUserRole) => Promise<PlaywrightApiClient>;
  apiLogs: ApiLogEntry[];
  logger: LoggerInstance;
  xsrfHeaders: Record<string, string>;
};

type LoggerInstance = ReturnType<typeof createLogger>;
type LoggerLevel = 'debug' | 'error' | 'info' | 'warn';

const baseUrl = stripTrailingSlash(resolveBaseUrl());
const redactedValue = '[REDACTED]';
const sensitiveKeyPattern =
  /authorization|cookie|displayname|email|firstname|forename|fullname|lastname|organisationidentifier|orgid|password|roles|secret|session|sessiontimeout|surname|token|userid|useridentifier|username/i;
const emailPattern = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const uuidPattern = /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi;
const queryValuePattern =
  /([?&](?:displayName|email|firstName|forename|fullName|lastName|organisationIdentifier|orgId|password|session|sessionTimeout|surname|token|userId|userIdentifier|userName)=)[^&#\s]+/gi;
const jsonSensitiveValuePattern =
  /("(?:displayName|email|firstName|forename|fullName|lastName|organisationIdentifier|orgId|password|session|sessionTimeout|surname|token|userId|userIdentifier|userName)"\s*:\s*)"[^"]*"/gi;
const authHeaderPattern = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi;

/** Names the failing service for HTTP 4xx/5xx, timeouts and connection errors seen by the API fixtures (contract section 3). */
async function attachApiServiceFailures(testInfo: TestInfo, entries: ApiLogEntry[]): Promise<void> {
  for (const entry of entries) {
    const status = typeof entry.status === 'number' ? entry.status : 0;
    if (status > 0 && status < 400) {
      continue;
    }
    await attachServiceFailure(testInfo, {
      url: entry.url,
      method: entry.method,
      status,
      durationMs: entry.durationMs,
      correlationId: entry.correlationId
    });
  }
}

export const test = base.extend<ApiFixtures>({
  logger: async ({ browserName: _browserName }, use, workerInfo) => {
    void _browserName;
    const logger = createLogger({
      serviceName: 'rpx-xui-manage-organisations-node-api',
      defaultMeta: { workerId: workerInfo.workerIndex },
      format: 'pretty'
    });
    await use(logger);
  },
  apiLogs: async ({ browserName: _browserName }, use, testInfo) => {
    void _browserName;
    const entries: ApiLogEntry[] = [];
    await flushPendingServiceFailures(testInfo);
    await use(entries);
    if (['failed', 'timedOut', 'interrupted'].includes(testInfo.status ?? '')) {
      await attachApiServiceFailures(testInfo, entries);
    }

    if (entries.length && (testInfo.status === 'failed' || testInfo.status === 'timedOut')) {
      const pretty = entries.map((entry) => JSON.stringify(entry, null, 2)).join('\n\n---\n\n');
      await fs.writeFile(testInfo.outputPath('node-api-calls.json'), JSON.stringify(entries, null, 2), 'utf8');
      await fs.writeFile(testInfo.outputPath('node-api-calls.pretty.txt'), pretty, 'utf8');
      await testInfo.attach('node-api-calls.json', {
        body: JSON.stringify(entries, null, 2),
        contentType: 'application/json'
      });
      await testInfo.attach('node-api-calls.pretty.txt', {
        body: pretty,
        contentType: 'text/plain'
      });
    }
  },
  anonymousClient: async ({ apiLogs, logger }, use) => {
    const client = await createNodeApiClient('anonymous', undefined, logger, apiLogs);
    try {
      await use(client);
    } finally {
      await client.dispose();
    }
  },
  apiClient: async ({ apiLogs, logger }, use, testInfo) => {
    const client = await withPhase(testInfo, 'auth', async () => {
      const storageState = await ensureApiStorageState(testInfo.workerIndex);
      return createNodeApiClient('authenticated', storageState, logger, apiLogs);
    });
    try {
      await use(client);
    } finally {
      await client.dispose();
    }
  },
  apiClientFor: async ({ apiLogs, logger }, use, testInfo) => {
    const clients: PlaywrightApiClient[] = [];
    const factory = async (role: ManageOrgUserRole): Promise<PlaywrightApiClient> => {
      const client = await withPhase(testInfo, 'auth', async () => {
        const storageState = await ensureApiStorageState(testInfo.workerIndex, role);
        return createNodeApiClient(role, storageState, logger, apiLogs);
      });
      clients.push(client);
      return client;
    };

    try {
      await use(factory);
    } finally {
      await Promise.all(clients.map((client) => client.dispose()));
    }
  },
  xsrfHeaders: async ({ browserName: _browserName }, use, testInfo) => {
    void _browserName;
    await ensureApiStorageState(testInfo.workerIndex);
    await use(xsrfHeadersFromStorageState(resolveApiStorageStatePath(testInfo.workerIndex)));
  }
});

const createNodeApiClient = async (
  role: 'anonymous' | 'authenticated' | ManageOrgUserRole,
  storageState: string | undefined,
  logger: LoggerInstance,
  apiLogs: ApiLogEntry[]
): Promise<PlaywrightApiClient> => {
  const context = await request.newContext({
    baseURL: baseUrl,
    extraHTTPHeaders: {
      'Content-Type': 'application/json'
    },
    ignoreHTTPSErrors: true,
    storageState
  });

  return new PlaywrightApiClient({
    baseUrl,
    name: `manage-org-node-api-${role}`,
    logger: createSanitizedApiClientLogger(logger),
    captureRawBodies: false,
    onResponse: (entry) => apiLogs.push(sanitizeApiLogEntry(entry)),
    requestFactory: async () => context
  });
};

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function createSanitizedApiClientLogger(logger: LoggerInstance): LoggerInstance {
  const sanitizedLogger = Object.create(logger) as LoggerInstance;

  (['debug', 'error', 'info', 'warn'] as LoggerLevel[]).forEach((level) => {
    sanitizedLogger[level] = ((message: unknown, ...meta: unknown[]) => {
      return logger[level](sanitizeApiLogString(message), ...meta.map((entry) => sanitizeApiConsoleValue(entry)));
    }) as LoggerInstance[typeof level];
  });

  sanitizedLogger.log = ((...args: unknown[]) => {
    return logger.log(...(args.map((entry) => sanitizeApiConsoleValue(entry)) as Parameters<LoggerInstance['log']>));
  }) as LoggerInstance['log'];

  sanitizedLogger.child = ((defaultMeta?: object) => {
    return createSanitizedApiClientLogger(logger.child(sanitizeApiLogValue(defaultMeta) as object));
  }) as LoggerInstance['child'];

  return sanitizedLogger;
}

function sanitizeApiConsoleValue(value: unknown): unknown {
  const sanitizedValue = sanitizeApiLogValue(value);

  if (Array.isArray(sanitizedValue)) {
    return sanitizedValue.map((entry) => sanitizeApiConsoleValue(entry));
  }

  if (!isPlainRecord(sanitizedValue)) {
    return sanitizedValue;
  }

  return Object.fromEntries(
    Object.entries(sanitizedValue).map(([key, entry]) => {
      if (key === 'apiCall' && isPlainRecord(entry)) {
        return [key, summarizeApiLogEntry(entry)];
      }

      return [key, sanitizeApiConsoleValue(entry)];
    })
  );
}

function summarizeApiLogEntry(entry: Record<string, unknown>): Record<string, unknown> {
  const keysToKeep = ['id', 'name', 'method', 'url', 'status', 'ok', 'timestamp', 'durationMs', 'correlationId', 'error'];

  return Object.fromEntries(keysToKeep.flatMap((key) => (entry[key] === undefined ? [] : [[key, entry[key]]])));
}

function sanitizeApiLogEntry(entry: ApiLogEntry): ApiLogEntry {
  return sanitizeApiLogValue(entry) as ApiLogEntry;
}

function sanitizeApiLogValue(value: unknown): unknown {
  if (typeof value === 'string') {
    return sanitizeApiLogString(value);
  }

  if (Array.isArray(value)) {
    return value.map((entry) => sanitizeApiLogValue(entry));
  }

  if (!isPlainRecord(value)) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => {
      if (sensitiveKeyPattern.test(key)) {
        return [key, redactedValue];
      }

      return [key, sanitizeApiLogValue(entry)];
    })
  );
}

function sanitizeApiLogString(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  return value
    .replace(jsonSensitiveValuePattern, `$1"${redactedValue}"`)
    .replace(emailPattern, redactedValue)
    .replace(authHeaderPattern, `$1 ${redactedValue}`)
    .replace(queryValuePattern, `$1${redactedValue}`)
    .replace(uuidPattern, redactedValue);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]';
}

export const __test__ = {
  createSanitizedApiClientLogger,
  sanitizeApiConsoleValue,
  sanitizeApiLogEntry,
  sanitizeApiLogValue
};
