# Juan Etinger Advisory — Professional Investment Reporting

A mobile-responsive, advisor-operated investment reporting dashboard rebuilt from the supplied project and adapted for **Vercel Node.js Functions**. The existing single-page dashboard, Supabase sign-in, client records, weekly report history, editing/deletion, CSV and JSON export/restore, browser print-to-PDF, and prepared email summaries are retained.

## Included features

- Charcoal, warm-gold and ivory responsive interface.
- Supabase Auth + Postgres storage with row-level security; client financial records are not stored in browser localStorage.
- Multiple advisor-managed client profiles, investment start dates and initial investments.
- Client-specific weekly reporting periods with Sunday reporting dates.
- Manual, verified beginning/ending portfolio values, contributions, withdrawals and commentary; historical reports can be edited/deleted.
- Weekly gain/loss and a **Modified Dietz estimate**. Aggregate cash flows are assumed to occur mid-period. This is not exact time-weighted return (TWR).
- TradingView advanced charts for AAPL, QQQ, SPY and IXIC. The script is included once and TradingView branding remains visible. Set the 1W interval in the widget where supported; chart history may cover longer periods.
- CoinGecko Demo API data for BTC, ETH and SOL: USD price, 24-hour change, market cap and provider timestamp where available.
- Browser print-to-PDF, CSV export, JSON backup/restore, copyable email summary and opening the user's email application. No email is sent automatically.
- Manual report commentary and financial calculations. No OpenAI or Finnhub dependency.

## Project structure

```text
api/
  config.js       # Vercel function: returns Supabase URL + public publishable/anon key
  crypto.js       # Vercel function: authenticated CoinGecko proxy
lib/
  auth.js         # Validates Supabase access tokens server-side
supabase/
  schema.sql      # Tables, indexes, RLS and ownership trigger
index.html        # Responsive dashboard
vercel.json       # Security response headers
.env.example      # Placeholder environment variables only
```

## 1. Supabase setup

1. Create a Supabase project on a plan appropriate for your use.
2. Run the complete `supabase/schema.sql` in Supabase SQL Editor.
3. Copy the Project URL and publishable/anon key from Project Settings / API Keys.
4. Enable Email authentication and create the advisor account.
5. Disable public sign-ups after creating the advisor account if this is an advisor-only workspace.
6. In Supabase Authentication URL Configuration, set the production Site URL to your Vercel deployment URL and add the required Vercel preview URLs if you use preview deployments.

The browser receives only the Supabase publishable/anon key. Row-level security is the database security boundary. Never put a service-role or secret key in the browser or in `SUPABASE_ANON_KEY`.

## 2. CoinGecko setup

1. Create a free CoinGecko Demo account at <https://www.coingecko.com/en/api>.
2. Generate a Demo API key.
3. Add it only as the Vercel environment variable `COINGECKO_API_KEY`.

The key is read only by `api/crypto.js`; it is not embedded in the dashboard HTML. The endpoint checks the Supabase bearer token before requesting market data. It includes a short in-memory cache, per-instance request throttling, timeout handling and stale-cache fallback. Serverless instances can scale independently, so these controls are not a globally coordinated quota system; CoinGecko's own limits still apply.

## 3. Vercel environment variables

In Vercel open **Project → Settings → Environment Variables** and create these three variables:

| Name | Value | Notes |
|---|---|---|
| `SUPABASE_URL` | Your Supabase Project URL | Example: `https://project-ref.supabase.co` |
| `SUPABASE_ANON_KEY` | Supabase publishable key or legacy anon key | Public client key; RLS protects data |
| `COINGECKO_API_KEY` | Your CoinGecko Demo API key | Server-side secret; do not prefix with `NEXT_PUBLIC_` |

Select Production, Preview and Development as needed. Save, then redeploy because environment-variable changes apply to new deployments. Do not create or use a Supabase `service_role` key for this app.

## 4. Deploy to Vercel

1. Create a **private** GitHub repository. Upload the contents of this project folder (the folder containing `index.html`, `api/`, `lib/` and `vercel.json`), not the ZIP file itself.
2. In <https://vercel.com>, choose **Add New → Project** and import the repository.
3. Framework Preset: **Other**.
4. Root Directory: `./` (or the subfolder containing this project if your repository has an extra parent folder).
5. Build Command: leave blank; Output Directory: leave blank; Install Command: leave blank (no build step or runtime package dependency is required).
6. Add the three environment variables above.
7. Deploy. Vercel automatically detects files under `api/` as Node.js Functions and serves `index.html` as the static site.
8. Add the deployed Vercel URL to Supabase Authentication URL Configuration, then redeploy if you changed environment variables.
9. Sign in and test creating a test client, saving/editing/deleting a test report, PDF print, CSV, JSON backup/restore, email preparation and crypto refresh.

## 5. Run locally with Android Termux

Requires Node.js 20+ and npm. Install the Vercel CLI globally:

```bash
pkg update && pkg upgrade -y
pkg install nodejs-lts git unzip nano -y
npm install -g vercel
termux-setup-storage
mkdir -p ~/projects/juan-etinger
cp ~/storage/downloads/Juan_Etinger_Advisory_Dashboard_Vercel.zip ~/projects/juan-etinger/
cd ~/projects/juan-etinger
unzip Juan_Etinger_Advisory_Dashboard_Vercel.zip
cd juan-etinger-dashboard
```

Create a private local environment file:

```bash
cp .env.example .env
nano .env
```

Enter your real values in `.env` (never paste them into chat or commit them to GitHub):

```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
COINGECKO_API_KEY=YOUR_COINGECKO_DEMO_API_KEY
```

Then run:

```bash
npm run check
vercel dev
```

The Vercel CLI may ask you to log in/link a project. For local-only testing, answer its prompts as appropriate; the local server URL is printed in Termux. If you prefer not to link the production project, use Vercel CLI's local development mode and keep `.env` private.

## 6. Financial methodology and data caveats

- Weekly gain/loss = ending value − beginning value − contributions + withdrawals.
- Weekly return = gain/loss ÷ (beginning value + 0.5 × (contributions − withdrawals)). This is a Modified Dietz estimate using a midpoint assumption for aggregate cash flows.
- Exact TWR requires valuations at external cash-flow boundaries or sufficient dated cash-flow and valuation data. The current weekly report model does not contain those details, so exact TWR is not claimed.
- Cumulative gain/loss can be distorted by missing weeks, incomplete history or inconsistent valuation dates.
- Current portfolio value is derived from the latest saved weekly ending valuation. If no report exists, the dashboard cannot know the current value.
- CoinGecko prices and market caps are provider-reported and may be delayed/unavailable. Missing provider fields should remain missing, not be invented.
- TradingView charts can show a longer history than one week. Do not describe the entire chart as a one-week-only chart.

## 7. Troubleshooting

- **Dashboard says database not configured:** verify `SUPABASE_URL` and `SUPABASE_ANON_KEY` in Vercel and redeploy. Test `/api/config` on the deployed domain; it should return the Supabase URL and public key.
- **Sign-in fails:** verify Email provider is enabled, advisor user exists, password is correct, and Supabase Auth URL settings include the deployed domain.
- **No clients/reports:** confirm `supabase/schema.sql` ran, you are signed into the intended advisor account, and RLS policies exist. Inspect browser console and Supabase logs.
- **Crypto returns 401:** sign in again; the endpoint requires a valid Supabase access token.
- **Crypto returns 503:** check that `COINGECKO_API_KEY` exists in the correct Vercel environment and redeploy.
- **Crypto returns 429/502:** check CoinGecko Demo quota/key permissions and retry after a short wait.
- **TradingView charts blank:** check network access, content blockers, browser compatibility and TradingView availability.
- **PDF is blank:** select a report, choose Print / Save PDF and wait for the print view to render.

## 8. Security and production readiness

- Keep the GitHub repository private and never commit `.env`, customer data or credentials.
- Use only the Supabase publishable/anon key in the browser. Never expose a service-role key.
- Disable public registration for this advisor-only workspace and enable MFA where available.
- The CoinGecko key is server-side only. `/api/crypto` validates the Supabase access token before proxying data.
- The in-memory cache and rate limiter are per serverless instance, not global abuse prevention. For a public/high-traffic production service, add a shared rate-limit store or gateway.
- This is an advisor-operated reporting tool, not a custodian, broker, portfolio accounting system or client-facing login portal. It is not a compliance certification. Review security, privacy, backup, retention and applicable regulatory requirements before entering real client financial information.
