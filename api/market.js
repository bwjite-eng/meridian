import { requireAdvisor } from '../lib/auth.js';

const MARKETS = {
  SPY: { name: 'S&P 500 ETF proxy (SPY)', kind: 'stock' },
  QQQ: { name: 'Nasdaq-100 ETF proxy (QQQ)', kind: 'stock' },
  DIA: { name: 'Dow Jones ETF proxy (DIA)', kind: 'stock' },
  BTC: { name: 'Bitcoin (BTC/USDT)', kind: 'crypto', providerSymbol: 'BINANCE:BTCUSDT' },
  ETH: { name: 'Ethereum (ETH/USDT)', kind: 'crypto', providerSymbol: 'BINANCE:ETHUSDT' },
  SOL: { name: 'Solana (SOL/USDT)', kind: 'crypto', providerSymbol: 'BINANCE:SOLUSDT' }
};

async function fetchSeries(symbol, date, token) {
  const market = MARKETS[symbol];
  const end = Math.floor(new Date(`${date}T23:59:59Z`).getTime() / 1000);
  const start = end - 6 * 24 * 60 * 60;
  const providerSymbol = market.providerSymbol || symbol;
  const endpoint = market.kind === 'crypto' ? 'crypto/candle' : 'stock/candle';
  const url = `https://finnhub.io/api/v1/${endpoint}?symbol=${encodeURIComponent(providerSymbol)}&resolution=D&from=${start}&to=${end}&token=${encodeURIComponent(token)}`;
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok || data.s !== 'ok' || !Array.isArray(data.c) || !data.c.length) {
    throw new Error('No observations returned');
  }
  const points = data.c.map((close, i) => ({ date: new Date(data.t[i] * 1000).toISOString().slice(0, 10), close }))
    .filter(point => point.date <= date);
  if (!points.length) throw new Error('No observations for requested date');
  const first = points[0].close, last = points.at(-1).close;
  return { name: market.name, symbol, assetClass: market.kind, source: 'Finnhub', asOf: points.at(-1).date,
    currency: market.kind === 'crypto' ? 'USDT' : 'USD', firstClose: first, lastClose: last,
    change: last - first, changePct: first ? (last - first) / first * 100 : null, points };
}

export default async function handler(req, res) {
  if (!await requireAdvisor(req)) return res.status(401).json({ error: 'Sign in to use this feature.' });
  const symbol = String(req.query.symbol || 'SPY').toUpperCase();
  const date = String(req.query.date || new Date().toISOString().slice(0, 10));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    return res.status(400).json({ error: 'Invalid reporting date.' });
  }
  if (!process.env.FINNHUB_API_KEY) {
    return res.status(503).json({ error: 'Market data is not configured. Add FINNHUB_API_KEY to Vercel environment variables.' });
  }
  try {
    if (symbol === 'OVERVIEW') {
      const entries = await Promise.all(Object.keys(MARKETS).map(async key => {
        try { return await fetchSeries(key, date, process.env.FINNHUB_API_KEY); }
        catch { return { symbol: key, name: MARKETS[key].name, assetClass: MARKETS[key].kind, unavailable: true }; }
      }));
      return res.status(200).json({ source: 'Finnhub', asOf: entries.filter(x => !x.unavailable).map(x => x.asOf).sort().at(-1) || null,
        reportingDate: date, markets: entries, disclaimer: 'Daily close observations. Equity ETFs are proxies, not official index levels; crypto pairs reflect Binance markets.' });
    }
    if (!MARKETS[symbol]) return res.status(400).json({ error: 'Unsupported market symbol.' });
    const result = await fetchSeries(symbol, date, process.env.FINNHUB_API_KEY);
    return res.status(200).json(result);
  } catch {
    return res.status(502).json({ error: 'Market data provider unavailable or no verified observations for this reporting date.' });
  }
}
