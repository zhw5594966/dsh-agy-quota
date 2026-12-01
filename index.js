import { cachedProbe, defaultCachePath, probe } from './probe.mjs';

export function apply(ctx, config = {}) {
  const get = cachedProbe(probe, 45000, Date.now, { cacheFile: defaultCachePath() });
  const preferences = () => ({ mode: config.mode === 'always' ? 'always' : 'agy', interval: [30, 60, 120, 300].includes(config.interval) ? config.interval : 60 });
  async function dispatch(endpoint, payload) {
    if (endpoint === 'status') return { ok: true, value: { snapshot: await get(), preferences: preferences() } };
    if (endpoint === 'refresh') return { ok: true, value: { snapshot: await get({ refresh: true }), preferences: preferences() } };
    if (endpoint === 'preferences') {
      if (!payload || !['agy', 'always'].includes(payload.mode) || ![30, 60, 120, 300].includes(payload.interval)) return { ok: false, error: { code: 'agy-quota/error', details: {}, message: 'Invalid preferences' } };
      const editor = ctx.get('configEditor');
      if (!editor || !ctx.fiber.entry) return { ok: false, error: { code: 'agy-quota/error', details: {}, message: 'Configuration cannot be saved' } };
      try { await editor.edit(ctx.fiber.entry, current => ({ ...current, mode: payload.mode, interval: payload.interval })); return { ok: true, value: { mode: payload.mode, interval: payload.interval } }; }
      catch { return { ok: false, error: { code: 'agy-quota/error', details: {}, message: 'Could not save configuration' } }; }
    }
    return { ok: false, error: { code: 'agy-quota/error', details: {}, message: 'Unknown operation' } };
  }
  ctx.inject(['connection'], scope => scope.effect(() => {
    const disposers = ['status', 'refresh', 'preferences'].map(endpoint => scope.connection.fetch.register({
      path: `/api/agy-quota/${endpoint}`, methods: ['POST'], requestBody: 'buffered',
      async fetch(request) {
        if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return new Response('Invalid content type', { status: 415 });
        let envelope;
        try { envelope = await request.json(); } catch { return new Response('Invalid JSON', { status: 400 }); }
        if (!envelope || envelope.type !== 'client-request' || envelope.method !== `agy-quota/${endpoint}` || typeof envelope.rpcId !== 'string' || envelope.rpcId.length > 128) return new Response('Invalid RPC envelope', { status: 400 });
        let result;
        try { result = await dispatch(endpoint, envelope.payload); } catch { result = { ok: false, error: { code: 'agy-quota/error', details: {}, message: 'Quota request failed' } }; }
        return Response.json({ type: 'server-response', rpcId: envelope.rpcId, result });
      }
    }));
    return () => disposers.forEach(dispose => dispose());
  }, 'Antigravity quota RPC'));
}
