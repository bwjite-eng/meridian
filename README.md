# Juan Etinger Advisory — Weekly Portfolio Reporting

A mobile-responsive, USD, total-portfolio reporting dashboard evolved from the supplied static dashboard. The original charcoal / warm-gold / ivory identity, portfolio value chart, weekly gain/loss calculation, edit/delete workflow, CSV export, and copyable client email summary have been retained and extended.

## Features

- Separate client profiles and client-specific reporting histories.
- Sunday-friendly weekly report dates, editable investment start dates, and generated 7-day reporting periods beginning on the entered historical investment date.
- Verified manual entry of beginning/ending values, contributions, withdrawals, and commentary for every report period.
- Update and delete any historical report; one report per client per report date.
- AI drafting for executive summaries, market commentary, risk assessments, investment outlooks, advisor notes, and investor education. The server prompt prohibits invented numbers, holdings, returns, market events, and historical facts.
- Blank optional sections are omitted from generated PDF and email output.
- Individual report print view (choose a report in the report selector, then Print / Save PDF), client-specific email summary, copy-email and open-email-app.
- CSV export and per-client JSON backup / restore.
- A Market Overview dashboard with six instrument tiles (SPY, QQQ, DIA, BTC/USDT, ETH/USDT, SOL/USDT), last available daily candle observation, 7-day change, source/as-of date, plus a selectable 7-day trend chart. The overview is snapshotted to the selected report and included in its PDF and email summary. The dashboard refreshes the overview and selected trend chart after saving a report. Crypto charts use Binance exchange pair symbols via Finnhub and depend on provider plan coverage. The graph shows no data when the provider has no verified observations; it never fabricates values.
- Supabase Auth and Postgres with row-level security; no browser localStorage is used for financial records.
- Vercel serverless API routes keep OpenAI and Finnhub secrets on the server.

## Local preview

The UI can be previewed by opening `index.html`, but authentication, database, AI, and market-data functions require a deployed/API-enabled environment and credentials. For local development use Vercel CLI (`npm i -g vercel`, then `vercel dev`) from this directory.

## Production configuration

1. Create a Supabase project.
2. In Supabase SQL Editor, run `supabase/schema.sql`.
3. In Supabase Authentication settings, configure the allowed site URL and redirect URLs for your Vercel domain. Create the advisor account in Supabase Auth (disable public sign-ups if only the firm should create accounts).
4. In Vercel, import this GitHub repository. Set the project root to `juan-etinger-dashboard` if the repository contains the parent directory; otherwise use the repository root.
5. Add these Vercel environment variables for Production (and Preview if desired):
   - `SUPABASE_URL` — Supabase project URL.
   - `SUPABASE_ANON_KEY` — Supabase publishable/anon key. This is intentionally public and protected by Supabase Auth + RLS; never use the service-role key in the browser.
   - `OPENAI_API_KEY` — secret OpenAI API key used only by `/api/ai`.
   - `OPENAI_MODEL` — optional; defaults to `gpt-4.1-mini`.
   - `FINNHUB_API_KEY` — secret Finnhub API key used only by `/api/market`.
6. Deploy. Open the Vercel URL, sign in with the Supabase advisor account, create client profiles, and start entering verified data.

## GitHub + Vercel, step by step

1. Unzip the project folder.
2. Create a new private GitHub repository (recommended because client reporting software should not be public unless the code contains no client data).
3. Upload the contents of this folder to the repository and commit to `main`.
4. In Vercel choose **Add New → Project**, import the repository, and deploy as a static frontend with Vercel Functions. No build command is required; the site entry point is `index.html` and API functions are in `api/`.
5. Add the environment variables above in **Project → Settings → Environment Variables**, then redeploy.
6. Configure Supabase Auth site/redirect URLs to match the Vercel domain. Run the SQL schema before using the application.
7. Test sign-in, add a test client, create/edit/delete a test report, test CSV/JSON export and restore, generate a PDF, and test AI and market chart after credentials are configured.

## Security and operational notes

- The browser uses only the Supabase anon key; authenticated sessions and row-level security restrict records to the owning advisor account. Never add a Supabase service-role key to frontend code.
- OpenAI and Finnhub keys are read only by Vercel serverless functions. Do not commit `.env` files or secrets to GitHub.
- Enable MFA for advisor accounts, restrict Supabase sign-up, use least-privilege account access, and establish encrypted backups, retention, incident response, and a privacy policy before storing real client records.
- The app is an implementation baseline, not a compliance certification. Have your security/compliance professional review it before production use. Add role-based access, audit logs, client portal authorization, encryption/key management, rate limiting, and tested disaster recovery as required by your obligations.
- AI output is an editable draft, not verified research or investment advice. Review all text before publication. AI does not retrieve market facts; market commentary must be grounded in the separately sourced market chart or facts you provide.
- Market chart uses Finnhub daily candles for liquid ETF proxies (SPY, QQQ, DIA), not official index levels. Crypto charts use Finnhub crypto candles for Binance BTCUSDT, ETHUSDT, and SOLUSDT pairs; these represent that exchange market, not a universal consolidated price. Provider access, symbol coverage, licensing, quotas, and market-data delay depend on the Finnhub plan. Display provider/source and as-of date alongside every chart. The overview and chart endpoints are refreshed after a report save and can also be refreshed manually. The selected report date is used for historical report snapshots; market candles are daily closes, not intraday live quotes.
- PDF generation uses the browser's Print / Save PDF function to create an individual report. Select the desired report first. Ensure the browser's print dialog uses **Save as PDF**.
- Investment start date is the anchor for generated consecutive 7-day periods. The final partial period ends on the selected reporting-through date. Sunday reporting can be used by selecting the relevant Sunday date; historical start dates are supported.

## Market overview interpretation

Each tile compares the first and last available daily candle observation in the seven-calendar-day window ending on the report date. Equities normally have fewer observations because exchanges close on weekends and holidays. SPY, QQQ and DIA are ETF proxies for broad US equity benchmarks; crypto figures are Binance trading pairs quoted in USDT. Provider symbol coverage and subscription permissions apply. The source, pair/proxy identity and as-of date are displayed with the data.

## Calculation

Weekly gain/loss = ending portfolio value − beginning portfolio value − contributions + withdrawals.

Weekly return = weekly gain/loss ÷ beginning portfolio value. This is a simple cash-flow-adjusted weekly calculation, not a time-weighted or money-weighted return methodology. Cumulative gain/loss sums the entered weekly gain/loss figures; it is not a substitute for a full performance attribution calculation.

Market observations fetched during a report refresh are saved as a JSON snapshot on that report, so its PDF can reproduce the source and as-of date later rather than silently substituting a newer chart.
