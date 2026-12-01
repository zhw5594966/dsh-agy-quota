import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseDiscovery, probe, cachedProbe, sanitizeSnapshot } from './probe.mjs';

test('validates discovered ports and process ids', () => {
  assert.deepEqual(parseDiscovery([{pid:5,port:1234},{pid:0,port:55},{pid:9,port:65536}]), [{pid:5,port:1234}]);
});
test('parses real wrapped response and never returns identity secrets', async () => {
  const result = await probe({find:async()=>[{pid:1,port:100}],call:async (port,method)=>method==='GetUserStatus' ? {userStatus:{planStatus:{planInfo:{planName:'Pro'}},csrfToken:'SECRET'}} : {response:{groups:[{displayName:'Gemini Models',buckets:[{window:'5h',remainingFraction:0.86,resetTime:'2026-12-01T00:00:00Z',accessToken:'SECRET'}]}]}}});
  assert.equal(result.status,'ok'); assert.equal(result.windows[0].remainingFraction,.86); assert.equal(result.plan,'Pro'); assert.ok(!JSON.stringify(result).includes('SECRET'));
});
test('missing worker and failed RPC do not invent quota', async()=>{
  assert.equal((await probe({find:async()=>[]})).reason,'no-worker');
  assert.equal((await probe({find:async()=>[{pid:1,port:100}],call:async()=>{throw Error('SECRET')}})).reason,'rpc-unavailable');
});
test('cache deduplicates and degrades failures', async()=>{
  let calls=0, now=0; const get=cachedProbe(async()=>{calls++;throw Error('SECRET')},100,()=>now);
  const [a,b]=await Promise.all([get(),get({refresh:true})]); assert.equal(calls,1); assert.deepEqual(a,b); assert.equal(a.reason,'discovery-failed'); assert.ok(!JSON.stringify(a).includes('SECRET'));
  await get(); assert.equal(calls,1); now=10001; await get(); assert.equal(calls,2);
});
test('retains last-known-good snapshot across refresh failures and persists sanitized cache to disk', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-agy-quota-test-'));
  const cacheFile = path.join(dir, 'snapshot.json');
  try {
    let now = 1000;
    let live = true;
    const good = { status: 'ok', reason: null, source: 'agy-acp-worker', plan: 'Pro', updatedAt: '2026-12-01T10:00:00.000Z', windows: [{ name: 'Gemini Models', kind: 'session', remainingFraction: 0.72, resetTime: '2026-12-01T15:00:00.000Z', secret: 'LEAK' }], token: 'LEAK' };
    const get = cachedProbe(async () => live ? good : { status: 'unavailable', reason: 'no-worker', source: 'agy-acp-worker', windows: [] }, 45000, () => now, { cacheFile });
    const first = await get();
    assert.equal(first.status, 'ok');
    assert.equal(first.stale, false);
    assert.equal(first.windows[0].remainingFraction, 0.72);
    assert.ok(!JSON.stringify(first).includes('LEAK'));

    const onDisk = await fs.readFile(cacheFile, 'utf8');
    assert.ok(!onDisk.includes('LEAK'));

    live = false;
    const refreshed = await get({ refresh: true });
    assert.equal(refreshed.status, 'ok');
    assert.equal(refreshed.stale, true);
    assert.equal(refreshed.staleReason, 'no-worker');
    assert.equal(refreshed.windows[0].remainingFraction, 0.72);

    // Simulate a cold restart when worker is idle: hydrates from disk cache.
    const coldGet = cachedProbe(async () => ({ status: 'unavailable', reason: 'no-worker', source: 'agy-acp-worker', windows: [] }), 45000, () => now, { cacheFile });
    const hydrated = await coldGet();
    assert.equal(hydrated.status, 'ok');
    assert.equal(hydrated.stale, true);
    assert.equal(hydrated.staleReason, 'no-worker');
    assert.equal(hydrated.plan, 'Pro');
    assert.equal(hydrated.windows[0].remainingFraction, 0.72);

    // Recovers live state when worker comes back.
    live = true;
    now += 20000;
    const recovered = await get({ refresh: true });
    assert.equal(recovered.status, 'ok');
    assert.equal(recovered.stale, false);
    assert.equal(recovered.staleReason, null);
    assert.equal(sanitizeSnapshot({ status: 'ok', updatedAt: 'bad', windows: [] }), null);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
