import { requireAdvisor } from '../lib/auth.js';

const CACHE_MS = 60_000;
const MIN_REFRESH_GAP_MS = 20_000;
let cached = null;
let lastFetchAt = 0;
const requestWindows = new Map();

function reply(res, status, payload, headers = {}) {
  for (const [key, value] of Object.entries({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers
  })) res.setHeader(key, value);
  return res.status(status).json(payload);
}

function clientAddress(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return String(raw || req.socket?.remoteAddress || 'unknown').split(',')[0].trim().slice(0, 100);
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return reply(res, 405, { error: 'Method not allowed.' });
  }

  if (!await requireAdvisor(req)) {
    return reply(res, 401, { error: 'Sign in to use this feature.' });
  }

  const apiKey = process.env.COINGECKO_API_KEY;
  if (!apiKey) {
    return reply(res, 503, { error: 'CoinGecko is not configured. Add COINGECKO_API_KEY to your Vercel environment variables.' });
  }

  const now = Date.now();
  const ip = clientAddress(req);
  const window = requestWindows.get(ip) || { start: now, count: 0 };
  if (now - window.start > 60_000) { window.start = now; window.count = 0; }
  window.count += 1;
  requestWindows.set(ip, window);
  if (window.count > 20) return reply(res, 429, { error: 'Too many market-data requests. Please wait a minute and try again.' }, { 'Retry-After': '60' });

  if (cached && now - cached.fetchedAt < CACHE_MS) return reply(res, 200, cached.data, { 'Cache-Control': 'private, max-age=30' });
  if (now - lastFetchAt < MIN_REFRESH_GAP_MS && cached) return reply(res, 200, cached.data, { 'Cache-Control': 'private, max-age=15' });
  lastFetchAt = now;

  try {
    const url = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin%2Cethereum%2Csolana&vs_currencies=usd&include_market_cap=true&include_24hr_change=true&include_last_updated_at=true';
    const upstream = await fetch(url, { headers: { 'x-cg-demo-api-key': apiKey, Accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
    if (!upstream.ok) {
      if (cached) return reply(res, 200, { ...cached.data, _meta: { ...cached.data._meta, stale: true } }, { 'Cache-Control': 'private, max-age=15' });
      return reply(res, upstream.status === 429 ? 429 : 502, { error: upstream.status === 429 ? 'CoinGecko rate limit reached. Try again shortly.' : 'CoinGecko market data is temporarily unavailable.' }, upstream.status === 429 ? { 'Retry-After': '60' } : {});
    }
    const data = await upstream.json();
    for (const id of ['bitcoin', 'ethereum', 'solana']) {
      if (!data[id] || typeof data[id].usd !== 'number' || !Number.isFinite(data[id].usd)) { delete data[id]; continue; }
      for (const field of ['usd_24h_change', 'usd_market_cap', 'last_updated_at']) {
        if (data[id][field] != null && !Number.isFinite(Number(data[id][field]))) delete data[id][field];
      }
    }
    data._meta = { source: 'CoinGecko Demo API', fetchedAt: now, stale: false };
    cached = { data, fetchedAt: now };
    return reply(res, 200, data, { 'Cache-Control': 'private, max-age=30' });
  } catch {
    if (cached) return reply(res, 200, { ...cached.data, _meta: { ...cached.data._meta, stale: true } }, { 'Cache-Control': 'private, max-age=15' });
    return reply(res, 502, { error: 'Unable to reach CoinGecko. Check the API key, network, and provider status.' });
  }
}
