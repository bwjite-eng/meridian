import { requireAdvisor } from '../../lib/auth.js';

const CACHE_MS = 60_000;
const MIN_REFRESH_GAP_MS = 20_000;
let cached = null;
let lastFetchAt = 0;
const requestWindows = new Map();

function reply(statusCode, payload, extraHeaders = {}) {
  return { statusCode, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', ...extraHeaders }, body: JSON.stringify(payload) };
}

export async function handler(event) {
  if (event.httpMethod !== 'GET') return reply(405, { error: 'Method not allowed.' }, { Allow: 'GET' });
  if (!await requireAdvisor({ headers: event.headers || {} })) return reply(401, { error: 'Sign in to use this feature.' });

  const apiKey = process.env.COINGECKO_API_KEY;
  if (!apiKey) return reply(503, { error: 'CoinGecko is not configured. Add COINGECKO_API_KEY to your hosting environment variables.' });

  const now = Date.now();
  const ip = event.headers?.['x-nf-client-connection-ip'] || event.headers?.['x-forwarded-for']?.split(',')[0] || 'unknown';
  const window = requestWindows.get(ip) || { start: now, count: 0 };
  if (now - window.start > 60_000) { window.start = now; window.count = 0; }
  window.count += 1;
  requestWindows.set(ip, window);
  if (window.count > 20) return reply(429, { error: 'Too many market-data requests. Please wait a minute and try again.' }, { 'Retry-After': '60' });

  if (cached && now - cached.fetchedAt < CACHE_MS) return reply(200, cached.data, { 'Cache-Control': 'private, max-age=30' });
  if (now - lastFetchAt < MIN_REFRESH_GAP_MS && cached) return reply(200, cached.data, { 'Cache-Control': 'private, max-age=15' });
  lastFetchAt = now;

  try {
    const url = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin%2Cethereum%2Csolana&vs_currencies=usd&include_market_cap=true&include_24hr_change=true&include_last_updated_at=true';
    const upstream = await fetch(url, { headers: { 'x-cg-demo-api-key': apiKey, Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
    if (!upstream.ok) {
      if (cached) return reply(200, { ...cached.data, _meta: { ...cached.data._meta, stale: true } }, { 'Cache-Control': 'private, max-age=15' });
      return reply(upstream.status === 429 ? 429 : 502, { error: upstream.status === 429 ? 'CoinGecko rate limit reached. Try again shortly.' : 'CoinGecko market data is temporarily unavailable.' });
    }
    const data = await upstream.json();
    for (const id of ['bitcoin', 'ethereum', 'solana']) {
      if (data[id] && (typeof data[id].usd !== 'number' || !Number.isFinite(data[id].usd))) delete data[id];
    }
    data._meta = { source: 'CoinGecko Demo API', fetchedAt: now, stale: false };
    cached = { data, fetchedAt: now };
    return reply(200, data, { 'Cache-Control': 'private, max-age=30' });
  } catch {
    if (cached) return reply(200, { ...cached.data, _meta: { ...cached.data._meta, stale: true } }, { 'Cache-Control': 'private, max-age=15' });
    return reply(502, { error: 'Unable to reach CoinGecko. Check the API key, network, and provider status.' });
  }
}
