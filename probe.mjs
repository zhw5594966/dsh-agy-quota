import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { parseQuotaSummary } from './quota-core.mjs';

// Only tokenless ACP workers are queried. Other server types require authenticated
// socket ownership verification and are deliberately not sent any credential.
export function parseDiscovery(value) {
  const entries = Array.isArray(value) ? value : value ? [value] : [];
  return entries.flatMap(x => {
    const pid = Number(x.pid), port = Number(x.port);
    return Number.isSafeInteger(pid) && pid > 0 && Number.isInteger(port) && port > 0 && port < 65536 ? [{ pid, port }] : [];
  });
}
export async function discover() {
  if (process.platform !== 'win32') throw new Error('unsupported-platform');
  const script = `$p=@(Get-CimInstance Win32_Process -Filter "Name='agy.exe'" | Where-Object {$_.CommandLine -match '(?i)\\bacp\\s+--worker\\b'} | Select-Object -ExpandProperty ProcessId); if($p.Count -gt 0){ @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object {$_.LocalAddress -eq '127.0.0.1' -and $_.OwningProcess -in $p} | ForEach-Object {[PSCustomObject]@{pid=$_.OwningProcess;port=$_.LocalPort}}) | ConvertTo-Json -Compress } else {'[]'}`;
  const stdout = await new Promise((resolve, reject) => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { timeout: 10000, windowsHide: true, maxBuffer: 65536 }, (error, out) => error ? reject(error) : resolve(out)));
  return parseDiscovery(JSON.parse(stdout.trim() || '[]'));
}
export function callLocal(port, method, body, timeout = 1200) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = http.request({ host: '127.0.0.1', port, path: `/exa.language_server_pb.LanguageServerService/${method}`, method: 'POST', headers: { 'Content-Type': 'application/json', 'Connect-Protocol-Version': '1', 'X-Codeium-Csrf-Token': '', 'Content-Length': Buffer.byteLength(payload) }, timeout }, res => {
      const chunks = []; let size = 0;
      res.on('data', chunk => { size += chunk.length; if (size > 1048576) req.destroy(); else chunks.push(chunk); });
      res.on('end', () => { try { if (res.statusCode !== 200) throw Error('http'); resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(Error('invalid-response')); } });
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(Error('timeout'))); req.on('error', reject); req.end(payload);
  });
}
export async function probe({ find = discover, call = callLocal } = {}) {
  const endpoints = await find();
  if (!endpoints.length) return { status: 'unavailable', reason: 'no-worker', source: 'agy-acp-worker', windows: [] };
  // Race discovered local ports; slow gRPC ports must not block a working HTTP port.
  const attempts = endpoints.slice(0, 16).map(async ({ port }) => {
    const raw = await call(port, 'RetrieveUserQuotaSummary', { forceRefresh: true });
    const windows = parseQuotaSummary(raw);
    if (!windows.some(w => w.remainingFraction !== null)) throw Error('empty');
    let plan = null;
    try {
      const identity = await call(port, 'GetUserStatus', { metadata: { ideName: 'antigravity', extensionName: 'antigravity', ideVersion: 'unknown', locale: 'en' } });
      const candidate = identity?.userStatus?.planStatus?.planInfo?.planName;
      // Strictly limit plan text instead of returning the account response.
      if (typeof candidate === 'string' && /^(free|pro|ultra|enterprise|teams|standard|paid)$/i.test(candidate)) plan = candidate;
    } catch {}
    return { status: 'ok', reason: null, source: 'agy-acp-worker', plan, updatedAt: new Date().toISOString(), windows };
  });
  try { return await Promise.any(attempts); }
  catch { return { status: 'unavailable', reason: 'rpc-unavailable', source: 'agy-acp-worker', windows: [] }; }
}
const PLAN_RE = /^(free|pro|ultra|enterprise|teams|standard|paid)$/i;
export function defaultCachePath() {
  const base = process.env.DSH_PROFILE_DIR || path.join(os.homedir(), '.dsh');
  return path.join(base, 'cache', 'dsh-agy-quota-snapshot.json');
}
export function sanitizeSnapshot(value) {
  if (!value || typeof value !== 'object' || value.status !== 'ok') return null;
  if (typeof value.updatedAt !== 'string' || !Number.isFinite(Date.parse(value.updatedAt))) return null;
  const rawWindows = Array.isArray(value.windows) ? value.windows.slice(0, 100) : [];
  const windows = [];
  for (const w of rawWindows) {
    if (!w || typeof w !== 'object' || typeof w.name !== 'string' || !['session', 'weekly'].includes(w.kind)) continue;
    const remaining = typeof w.remainingFraction === 'number' && Number.isFinite(w.remainingFraction)
      ? Math.max(0, Math.min(1, w.remainingFraction))
      : null;
    const resetTime = typeof w.resetTime === 'string' && Number.isFinite(Date.parse(w.resetTime))
      ? new Date(w.resetTime).toISOString()
      : null;
    windows.push({ name: w.name.slice(0, 80), kind: w.kind, remainingFraction: remaining, resetTime });
  }
  if (!windows.some(w => w.remainingFraction !== null)) return null;
  const plan = typeof value.plan === 'string' && PLAN_RE.test(value.plan) ? value.plan : null;
  return {
    status: 'ok',
    reason: null,
    source: 'agy-acp-worker',
    plan,
    updatedAt: new Date(value.updatedAt).toISOString(),
    windows,
    stale: false,
    staleReason: null
  };
}
async function readCachedSnapshot(cacheFile) {
  if (!cacheFile) return null;
  try {
    return sanitizeSnapshot(JSON.parse(await fs.readFile(cacheFile, 'utf8')));
  } catch {
    return null;
  }
}
async function writeCachedSnapshot(cacheFile, snapshot) {
  if (!cacheFile || !snapshot) return;
  try {
    await fs.mkdir(path.dirname(cacheFile), { recursive: true });
    const tmp = `${cacheFile}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(snapshot), 'utf8');
    await fs.rename(tmp, cacheFile);
  } catch {}
}
export function cachedProbe(run = probe, ttlMs = 45000, clock = Date.now, { cacheFile = null } = {}) {
  let last, lastGood, loadedDisk = false, expiry = 0, pending;
  return ({ refresh = false } = {}) => {
    if (pending) return pending;
    if (!refresh && last && clock() < expiry) return Promise.resolve(last);
    pending = (async () => {
      if (!loadedDisk) {
        loadedDisk = true;
        lastGood = await readCachedSnapshot(cacheFile);
      }
      let value;
      try {
        value = await run();
      } catch {
        value = { status: 'unavailable', reason: 'discovery-failed', source: 'agy-acp-worker', windows: [] };
      }
      const clean = sanitizeSnapshot(value);
      if (clean) {
        lastGood = clean;
        last = clean;
        expiry = clock() + ttlMs;
        await writeCachedSnapshot(cacheFile, clean);
        return clean;
      }
      if (lastGood) {
        last = { ...lastGood, stale: true, staleReason: value?.reason || 'discovery-failed' };
        expiry = clock() + Math.min(ttlMs, 10000);
        return last;
      }
      last = value;
      expiry = clock() + 10000;
      return value;
    })().finally(() => { pending = null; });
    return pending;
  };
}
