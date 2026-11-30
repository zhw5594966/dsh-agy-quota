import test from 'node:test';
import assert from 'node:assert/strict';
import { apply } from './index.js';

test('host registers and disposes authenticated connection routes; invalid preferences return valid RPC errors', async () => {
  const routes = new Map();
  const scope = { connection: { fetch: { register(route) { routes.set(route.path,route); return () => routes.delete(route.path); } } }, effect(fn) { this.dispose=fn(); } };
  const ctx = { fiber:{entry:{}}, get(){return undefined}, inject(names,fn){fn(scope)} };
  apply(ctx, {});
  assert.equal(routes.size,3);
  const route=routes.get('/api/agy-quota/preferences');
  const body={type:'client-request',rpcId:'test',method:'agy-quota/preferences',payload:{mode:'bad',interval:60}};
  const response=await route.fetch(new Request('http://localhost/api/agy-quota/preferences',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));
  const data=await response.json();
  assert.equal(data.result.ok,false); assert.equal(typeof data.result.error.code,'string'); assert.deepEqual(data.result.error.details,{});
  scope.dispose(); assert.equal(routes.size,0);
});
