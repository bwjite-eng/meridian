import { requireAdvisor } from '../lib/auth.js';
export default async function handler(req, res) {
  if (!await requireAdvisor(req)) return res.status(401).json({ error: 'Sign in to use this feature.' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: 'AI is not configured. Add OPENAI_API_KEY in Vercel environment variables.' });
  const { section, report, client } = req.body || {};
  const allowed = new Set(['executiveSummary','marketCommentary','riskAssessment','investmentOutlook','advisorNotes','education']);
  if (!allowed.has(section)) return res.status(400).json({ error: 'Unsupported report section.' });
  const prompts = {
    executiveSummary: 'Draft a concise professional executive summary using only the supplied verified portfolio data and advisor commentary.',
    marketCommentary: 'Draft neutral market commentary using only the verified market_data snapshot supplied in the report context, if present. If no market_data is supplied, do not state or imply any current or historical market movement; ask for verified facts.',
    riskAssessment: 'Draft a cautious risk assessment using only supplied context. Do not infer holdings, exposures, volatility, risk scores, or suitability.',
    investmentOutlook: 'Draft a balanced investment outlook based only on supplied context. Do not forecast returns or invent macroeconomic facts.',
    advisorNotes: 'Turn supplied advisor commentary into clear professional advisor notes without adding factual claims.',
    education: 'Draft a short general investor education explanation relevant to the supplied context. Clearly distinguish general education from personalized advice.'
  };
  try {
    const upstream = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4.1-mini', input: [
        { role: 'system', content: 'You assist an investment adviser with careful report drafting. Never invent financial figures, holdings, transactions, returns, dates, market events, or historical data. Use only the provided facts. If information is insufficient, say so plainly. Do not claim to be a financial adviser.' },
        { role: 'user', content: `${prompts[section]}\nClient: ${client || 'Not supplied'}\nVerified report context (USD): ${JSON.stringify(report || {})}\nReturn only the draft text.` }
      ] })
    });
    const data = await upstream.json();
    if (!upstream.ok) return res.status(upstream.status).json({ error: data.error?.message || 'AI provider request failed.' });
    const text = data.output?.flatMap(x => x.content || []).filter(x => x.type === 'output_text').map(x => x.text).join('\n').trim();
    if (!text) return res.status(502).json({ error: 'AI provider returned no draft.' });
    return res.status(200).json({ text });
  } catch (e) { return res.status(500).json({ error: 'AI service unavailable.' }); }
}
