import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDiscovery, probe, cachedProbe } from './probe.mjs';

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
