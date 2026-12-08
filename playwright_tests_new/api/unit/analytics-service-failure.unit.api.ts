import { expect, test } from '@playwright/test';

import {
  attachServiceFailure,
  buildServiceFailureRecord,
  flushPendingServiceFailures,
  listenForBrowserServiceFailures,
  recordServiceFailure,
  redactUrlPath,
  serviceForPath
} from '../../common/analytics/serviceFailure';

type Attachment = { name: string; body: string; contentType: string };
function fakeInfo() {
  const attachments: Array<Attachment & { body: Buffer }> = [];
  return {
    attachments: attachments as never,
    attach: async (name: string, options: { body: string; contentType: string }) => {
      attachments.push({ name, body: Buffer.from(options.body), contentType: options.contentType } as never);
    },
    list: () => attachments.map((attachment) => JSON.parse(attachment.body.toString()))
  };
}

test.describe('analytics service-failure helper', () => {
  test('keeps path only and masks long identifiers', () => {
    expect(redactUrlPath('https://host.example/data/internal/cases/1234567890123456?token=abc#frag')).toBe(
      '/data/internal/cases/:id'
    );
    expect(redactUrlPath('/api/x/123e4567-e89b-12d3-a456-426614174000')).toBe('/api/x/:id');
    expect(redactUrlPath('/api/cases/Ab12Cd34Ef56')).toBe('/api/cases/:id');
    expect(redactUrlPath('/api/cases/Ab12%43d34Ef56')).toBe('/api/cases/:id');
    expect(redactUrlPath('/documents/opaqueDocumentReferenceABCDEF012345')).toBe('/documents/:id');
    expect(redactUrlPath('/api/v2/user/details')).toBe('/api/v2/user/details');
  });

  test('names the logical service from the path', () => {
    expect(serviceForPath('/api/organisation')).toBe('rd-professional-api');
    expect(serviceForPath('/api/caaCases')).toBe('aac-manage-case-assignment');
    expect(serviceForPath('/api/termsAndConditions/123')).toBe('xui-terms-and-conditions');
    expect(serviceForPath('/api/anything')).toBe('xui-manage-organisations');
    expect(serviceForPath('/unknown')).toBe('xui-manage-organisations');
  });

  test('builds a record with no host or query and rejects bad input', () => {
    const record = buildServiceFailureRecord({
      url: 'https://h.example/api/accounts?x=1',
      method: 'post',
      status: 504,
      durationMs: 30012.4
    });
    expect(record).toEqual({
      service: 'rd-professional-api',
      method: 'POST',
      url_path: '/api/accounts',
      status: 504,
      duration_ms: 30012
    });
    expect(JSON.stringify(record)).not.toContain('h.example');
    expect(buildServiceFailureRecord({ url: '/x', method: 'TRACE', status: 500 })).toBeUndefined();
    expect(buildServiceFailureRecord({ url: '/x', method: 'GET', status: 500, service: 'Bad Service!' })).toBeUndefined();
  });

  test('caps attachments per test and never throws', async () => {
    const info = fakeInfo();
    for (let index = 0; index < 8; index += 1) {
      await attachServiceFailure(info as never, { url: `/api/r${index}`, method: 'GET', status: 500 });
    }
    expect(info.list()).toHaveLength(5);
    const broken = { attach: async () => Promise.reject(new Error('nope')) };
    await expect(attachServiceFailure(broken as never, { url: '/api/x', method: 'GET', status: 500 })).resolves.toBe(false);
    await expect(attachServiceFailure(undefined, { url: '/api/x', method: 'GET', status: 500 })).resolves.toBe(false);
  });

  test('does not duplicate a record already attached', async () => {
    const info = fakeInfo();
    await attachServiceFailure(info as never, { url: '/api/x', method: 'GET', status: 502 });
    await expect(attachServiceFailure(info as never, { url: '/api/x?y=1', method: 'GET', status: 502 })).resolves.toBe(false);
  });

  test('queues records raised outside a test and flushes them to the next one', async () => {
    const original = process.stderr.write.bind(process.stderr);
    process.stderr.write = (() => true) as never;
    try {
      recordServiceFailure({ url: 'https://h.example/auth/login', method: 'GET', status: 503, durationMs: 12 });
    } finally {
      process.stderr.write = original;
    }
    const info = fakeInfo();
    await flushPendingServiceFailures(info as never);
    expect(info.list()).toEqual([
      { service: 'xui-manage-organisations', method: 'GET', url_path: '/auth/login', status: 503, duration_ms: 12 }
    ]);
    await flushPendingServiceFailures(info as never);
    expect(info.list()).toHaveLength(1);
  });

  test('browser listener records >=400 and slow responses only, deduplicated', async () => {
    type Handler = (value: unknown) => void;
    const handlers: Map<string, Handler> = new Map();
    const page = { on: (event: string, handler: (value: unknown) => void) => void handlers.set(event, handler) };
    let clock = 0;
    const listener = listenForBrowserServiceFailures(page as never, { now: () => clock });
    const call = (url: string, status: number, elapsed: number) => {
      const request = { method: () => 'GET' };
      clock = 1000;
      handlers.get('request')?.(request);
      clock = 1000 + elapsed;
      handlers.get('response')?.({ status: () => status, url: () => url, request: () => request });
    };
    call('https://h.example/api/ok?x=1', 200, 100);
    call('https://h.example/api/slow?x=1', 200, 3500);
    call('https://h.example/api/organisation?token=secret', 500, 40);
    call('https://h.example/api/organisation?token=other', 500, 40);
    handlers.get('response')?.({
      status: () => {
        throw new Error('boom');
      }
    });
    const info = fakeInfo();
    await listener.flush(info as never);
    expect(info.list().map((record) => `${record.service} ${record.url_path} ${record.status}`)).toEqual([
      'xui-manage-organisations /api/slow 200',
      'rd-professional-api /api/organisation 500'
    ]);
    expect(JSON.stringify(info.list())).not.toContain('secret');
  });
});
