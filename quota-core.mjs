// Quota summary shape follows Javis603/token-monitor; see THIRD_PARTY_NOTICES.md.
const MAX_GROUPS = 100;
const MAX_BUCKETS = 30;

function resetTime(value) {
  if (value == null || value === '') return null;
  const date = new Date(typeof value === 'number' && value < 20_000_000_000 ? value * 1000 : value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

function bucketKind(bucket) {
  for (const raw of [bucket?.window, bucket?.bucketId, bucket?.displayName]) {
    const value = String(raw ?? '').trim().toLowerCase().replaceAll('_', '-').replace(/ limit$/, '');
    if (value === 'weekly' || value.endsWith('-weekly')) return 'weekly';
    if (['session', '5h', '5-hour', 'five hour', 'five-hour'].some((alias) => value === alias || value.endsWith(`-${alias}`))) return 'session';
  }
  return null;
}

// Construct an allowlisted projection: arbitrary server fields, including credentials,
// never leave the host. Invalid or unavailable values are not treated as zero.
export function parseQuotaSummary(payload) {
  const summary = payload?.response ?? payload?.summary ?? payload;
  const groups = Array.isArray(summary?.groups) ? summary.groups.slice(0, MAX_GROUPS) : [];
  const windows = [];
  for (const group of groups) {
    // Server-controlled labels are not trusted text: project only known group names.
    const label = typeof group?.displayName === 'string' ? group.displayName.trim().toLowerCase() : '';
    const name = ({ 'gemini': 'Gemini', 'gemini models': 'Gemini Models', 'gemini 4 argon': 'Gemini 4 Argon', 'claude and gpt models': 'Claude and GPT models', 'claude and gpt': 'Claude and GPT models', 'claude/gpt': 'Claude and GPT models' })[label] || 'Other models';
    for (const bucket of (Array.isArray(group?.buckets) ? group.buckets.slice(0, MAX_BUCKETS) : [])) {
      const kind = bucketKind(bucket);
      if (!kind) continue;
      const nested = bucket?.remaining;
      const fraction = bucket?.remainingFraction ?? nested?.remainingFraction ?? (nested?.case === 'remainingFraction' ? nested.value : null);
      const remaining = !bucket?.disabled && typeof fraction === 'number' && Number.isFinite(fraction) ? Math.max(0, Math.min(1, fraction)) : null;
      windows.push({ name: name || 'Quota', kind, remainingFraction: remaining, resetTime: resetTime(bucket?.resetTime) });
    }
  }
  return windows;
}

export function formatCountdown(iso, now = Date.now()) {
  const end = Date.parse(iso);
  if (!Number.isFinite(end)) return '—';
  const minutes = Math.ceil(Math.max(0, end - now) / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes % 1440 / 60);
  const mins = minutes % 60;
  return days ? `${days}d ${hours}h ${mins}m` : hours ? `${hours}h ${mins}m` : `${mins}m`;
}

export function createQuotaCache(probe, { ttlMs = 60000, now = Date.now } = {}) {
  let value, expires = 0, pending;
  return async function get({ refresh = false } = {}) {
    if (pending) return pending;
    if (!refresh && value && now() < expires) return value;
    pending = Promise.resolve().then(probe).then((result) => {
      // Do not expose raw probe objects or exception messages.
      const windows = parseQuotaSummary(result);
      value = { status: windows.some((w) => w.remainingFraction !== null) ? 'ok' : 'unavailable', source: 'local-rpc', updatedAt: new Date(now()).toISOString(), windows };
      expires = now() + ttlMs;
      return value;
    }).catch(() => {
      value = { status: 'unavailable', source: 'local-rpc', updatedAt: new Date(now()).toISOString(), windows: [] };
      expires = now() + Math.min(ttlMs, 10000);
      return value;
    }).finally(() => { pending = undefined; });
    return pending;
  };
}
