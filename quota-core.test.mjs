import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuotaSummary, formatCountdown, createQuotaCache } from './quota-core.mjs';

test('parses grouped session and weekly windows without inventing missing values', () => {
  const windows = parseQuotaSummary({ response: { groups: [{ displayName: 'Gemini', buckets: [
    { window: '5_hour', remainingFraction: 0.42, resetTime: 1800000000 },
    { bucketId: 'gemini-weekly', remaining: { case: 'remainingFraction', value: 0.8 } },
    { window: 'weekly', disabled: true, remainingFraction: 1 },
    { window: 'unknown', remainingFraction: 0.4 }
  ] }] } });
  assert.equal(windows.length, 3);
  assert.equal(windows[0].remainingFraction, 0.42);
  assert.equal(windows[0].resetTime, '2027-01-15T08:00:00.000Z');
  assert.equal(windows[1].remainingFraction, 0.8);
  assert.equal(windows[2].remainingFraction, null);
});

test('countdowns round up, clamp at zero, and handle missing timestamps', () => {
  const now = Date.parse('2026-01-01T00:00:00Z');
  assert.equal(formatCountdown('2026-01-02T02:01:01Z', now), '1d 2h 2m');
  assert.equal(formatCountdown('2025-12-31T00:00:00Z', now), '0m');
  assert.equal(formatCountdown(null, now), '—');
});

test('only allowlisted output survives; fields with credentials never leave cache', async () => {
  const secret = 'super-sensitive-credential';
  const get = createQuotaCache(async () => ({ token: secret, groups: [{ displayName: 'Gemini', csrfToken: secret, buckets: [{ window: 'weekly', remainingFraction: 0.25, cookie: secret, resetTime: '2027-01-01T00:00:00Z' }] }] }));
  const result = await get();
  assert.equal(result.status, 'ok');
  assert.ok(!JSON.stringify(result).includes(secret));
});

test('coalesces concurrent calls, caches, and refreshes on demand', async () => {
  let calls = 0, now = 0;
  const get = createQuotaCache(async () => { calls++; return { groups: [{ displayName: 'Gemini', buckets: [{ window: 'weekly', remainingFraction: 1 }] }] }; }, { ttlMs: 100, now: () => now });
  await Promise.all([get(), get(), get({ refresh: true })]);
  assert.equal(calls, 1);
  await get(); assert.equal(calls, 1);
  now = 101; await get(); assert.equal(calls, 2);
  await get({ refresh: true }); assert.equal(calls, 3);
});

test('failure returns sanitized unavailable, never a fabricated reading', async () => {
  const get = createQuotaCache(async () => { throw Error('token=secret'); });
  const result = await get();
  assert.equal(result.status, 'unavailable');
  assert.deepEqual(result.windows, []);
  assert.ok(!JSON.stringify(result).includes('secret'));
});
