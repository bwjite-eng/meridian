# Juan Etinger Advisory — Professional Investment Reporting

A mobile-responsive investment reporting dashboard rebuilt from the supplied project. It preserves the original single-page dashboard, Supabase sign-in, client records, weekly report history, editing/deletion, CSV and JSON export/restore, print-to-PDF, and prepared email summaries.

## What is included

- Charcoal, warm-gold and ivory responsive interface.
- Supabase Auth + Postgres storage; financial records are not stored in browser localStorage.
- Multiple advisor-managed client profiles, each with name, email, investment start date and initial investment. Current portfolio value is derived from the latest saved weekly valuation.
- Client-specific weekly periods anchored to that client's start date, with Sunday reporting dates.
- Manual, verified entry of beginning value, contributions, withdrawals and ending value; editable/deletable historical reports.
- Cash-flow-adjusted weekly gain/loss and a **Modified Dietz estimate** for weekly return. Because the existing weekly record model stores aggregate contributions/withdrawals without transaction dates or intra-period valuations, it cannot calculate exact time-weighted return. The estimate assumes net cash flows occur at mid-period and is labelled accordingly. Do not present it as exact TWR.
- Four TradingView advanced charts: AAPL, QQQ, SPY and IXIC. The module script is included once; TradingView controls/branding remain visible. The widget timeframe can be set to 1W where supported; chart history may cover more than one week.
- BTC, ETH and SOL price, 24-hour percentage change, market capitalization and provider timestamp from CoinGecko Demo API. The key is read only by the Netlify server function.
- Browser print dialog for PDF, CSV export, JSON backup/restore, copyable email summary, and opening the user's email app. No email is sent automatically.
- Manual report writing and automatic financial calculations. No OpenAI or Finnhub integration is included.

## Existing project inspection and changes

The uploaded project was a static HTML/JavaScript dashboard using Supabase, with Vercel-style API routes. It already contained client/report CRUD, weekly report periods, charting, CSV/JSON tools and print/email output. Its market data depended on Finnhub and its optional drafting endpoint depended on OpenAI. The prior performance formula was a simple cash-flow adjustment and the original database schema did not store initial investment.

This rebuild keeps the useful single-page dashboard and Supabase structure, removes the OpenAI/Finnhub endpoints and Vercel configuration, adds the four requested TradingView charts, adds a server-side CoinGecko function, adds the initial investment field and improves the return methodology label. Hosting is configured for Netlify Free, whose published plan supports commercial projects subject to monthly usage limits. The project is an advisor workspace, not a client-facing portal.

## Free services and limitations

- **Supabase Free:** authentication and Postgres database. Free-plan limits, pausing, backups and availability can change; review the current Supabase plan details before storing business-critical records.
- **CoinGecko Demo API:** create a free Demo API key and use it only as `COINGECKO_API_KEY` in Netlify environment variables. Demo quotas and endpoint permissions apply.
- **TradingView widgets:** third-party hosted widgets; they may load external resources and are subject to TradingView's widget terms, branding and market-data availability.
- **Netlify Free:** commercial projects are allowed according to Netlify's Free-plan announcement, but there is a 300-credit monthly hard limit on the current credit-based plan. The site/functions can pause when the limit is reached. Check the current terms and pricing before launch.
- No paid OpenAI or Finnhub dependency. No paid API is required by this implementation.

## 1. Supabase setup

1. Create a project at <https://supabase.com> on the Free plan.
2. Open **SQL Editor → New query**.
3. Paste and run the complete `supabase/schema.sql` file.
4. Open **Project Settings → API** (or API Keys) and copy the Project URL and publishable/anon key. Never use the `service_role` key in the browser or in `SUPABASE_ANON_KEY`.
5. In **Authentication → Providers**, enable Email. Create the advisor account from the Supabase dashboard / user management. For a private advisor workspace, disable public sign-ups after creating the account.
6. Configure the allowed site URL and redirect URLs to your Netlify site URL.
7. MFA is strongly recommended for the advisor account.

The SQL enables RLS on both client and report tables. Rows are scoped to `auth.uid()`, and a trigger prevents a report being linked to a client belonging to another advisor account. The frontend uses only the public anon/publishable key; RLS is the security boundary.

## 2. CoinGecko API setup

1. Create a free CoinGecko Demo account at <https://www.coingecko.com/en/api>.
2. Generate a Demo API key.
3. Do **not** paste it into `index.html`, browser JavaScript, GitHub, or chat.
4. Add it privately in Netlify as `COINGECKO_API_KEY`.

The function requests only Bitcoin, Ethereum and Solana in USD. It has a short in-memory cache, a per-instance request throttle, timeout handling and stale-cache fallback. Serverless instances can scale independently, so this is basic protection, not a globally coordinated quota system. CoinGecko's own rate limits still apply.

## 3. Configure environment variables

Copy `.env.example` as a reference. For Netlify production, add these in **Site configuration → Environment variables**:

| Variable | Value | Exposure |
|---|---|---|
| `SUPABASE_URL` | Your Supabase project URL | Used by config endpoint |
| `SUPABASE_ANON_KEY` | Supabase publishable/anon key | Public key; protected by Auth + RLS |
| `COINGECKO_API_KEY` | CoinGecko Demo key | Server-side secret only |

Never set the Supabase service-role key here. Never commit `.env` files. `.gitignore` excludes `.env*` except `.env.example`.

## 4. Run locally

Requires Node.js 20 or newer and npm.

```bash
npm install
cp .env.example .env
# Edit .env privately with your own values
npm run dev
```

Netlify CLI loads `.env` for local functions. Open the local URL printed by Netlify CLI (normally `http://localhost:8888`). Do not upload `.env` to GitHub.

## 5. Android Termux setup

1. Install Termux from the official F-Droid/GitHub distribution (avoid outdated Play Store builds).
2. In Termux run:

```bash
pkg update && pkg upgrade -y
pkg install nodejs-lts git unzip nano -y
```

3. Move the ZIP into Termux storage (if needed):

```bash
termux-setup-storage
mkdir -p ~/projects/juan-etinger
cp ~/storage/downloads/Juan_Etinger_Advisory_Dashboard_Updated.zip ~/projects/juan-etinger/
cd ~/projects/juan-etinger
unzip Juan_Etinger_Advisory_Dashboard_Updated.zip
cd juan-etinger-dashboard
```

4. Install dependencies and configure environment:

```bash
npm install
cp .env.example .env
nano .env
```

5. Enter the Supabase URL, Supabase anon/publishable key and CoinGecko Demo key in `nano`. Save with **Ctrl+O**, Enter, then **Ctrl+X**. Keep this file private.
6. Start the local site:

```bash
npm run dev
```

7. Open the localhost URL shown by Netlify CLI in your Android browser. The API endpoints require a valid Supabase advisor session.

If the Netlify CLI installation is too large or unsupported on the device, use Termux to edit/test the source and deploy from GitHub using the Netlify web dashboard instead.

## 6. GitHub and Netlify deployment

1. Create a **private** GitHub repository. Do not put client records or `.env` in the repository.
2. Upload the contents of `juan-etinger-dashboard/` (not the ZIP file itself) and commit to the `main` branch.
3. Sign in at <https://app.netlify.com>, choose **Add new project → Import an existing project**, and connect the repository.
4. Set the base directory to the project root if the repository contains the project folder. Publish directory is `.`; functions directory is `netlify/functions` (already set in `netlify.toml`). No build command is required.
5. Add `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `COINGECKO_API_KEY` under Site configuration → Environment variables.
6. Deploy. Copy the Netlify site URL and add it to Supabase Auth's Site URL and redirect URL allowlist.
7. Re-deploy after changing environment variables.
8. Sign in with the advisor account, create a test client, save a test report, edit/delete it, test PDF print, CSV, JSON backup/restore, email draft and crypto refresh.

Netlify Free is currently described as usable for commercial projects, with a 300-credit monthly hard limit. If usage exceeds the limit, projects may pause until the next cycle. Confirm the current plan/terms in your account before depending on it for live client reporting.

## 7. Using the dashboard

1. Sign in as the advisor.
2. Add each client. Set their investment start date and initial investment, then save client details.
3. Select a client and generate weekly periods through the desired Sunday/reporting date.
4. Select a period, enter verified beginning/ending portfolio values and actual contributions/withdrawals, then write commentary and optional report sections manually.
5. Save. Select a historical report from the report selector to edit it; use Delete in the history table to remove one.
6. Use **Print / Save PDF** to preview the browser print layout and choose Save as PDF. Use CSV or JSON backup for exports. JSON restore imports report rows into the currently selected client; it does not create client profiles.
7. Email summary prepares a draft in the dashboard. Copy it or open your email app; nothing is sent automatically.

Weekly reports are **not fabricated or silently auto-populated**. A report period can be generated for each Sunday, but an advisor must enter/verify portfolio valuations and cash flows before saving. This is necessary because the system cannot know a client's portfolio value without a trusted valuation source.

## 8. Performance methodology and data caveats

- Weekly gain/loss = ending value − beginning value − contributions + withdrawals.
- Weekly return = gain/loss ÷ (beginning value + 0.5 × (contributions − withdrawals)). This is a Modified Dietz estimate using a midpoint assumption for aggregate cash flows.
- Exact time-weighted return requires valuations at each external cash-flow boundary or dated cash flows plus valuation data. The supplied weekly record model does not contain those details, so exact TWR is not claimed.
- Cumulative gain/loss is the sum of recorded weekly gain/loss values. It is not a substitute for full performance attribution and may be distorted by missing weeks, incomplete history or inconsistent valuation dates.
- Initial investment is stored on the client profile; current portfolio value is derived from the latest saved report ending value. If no report exists, current value is unavailable, not zero as a factual claim.
- CoinGecko timestamps reflect the provider response; prices and market caps may be delayed or unavailable. USD prices are provider-reported.
- TradingView charts may show a period longer than one week. Choose 1W interval in the chart UI if available; do not interpret the entire visible chart as a one-week-only chart.

## 9. Troubleshooting

- **Database not configured:** check `SUPABASE_URL` and `SUPABASE_ANON_KEY` in Netlify and redeploy.
- **Sign-in fails:** confirm the advisor user exists, Email provider is enabled, and password is correct.
- **No clients/reports:** run `supabase/schema.sql`; confirm the signed-in account owns the rows; inspect browser console and Supabase logs.
- **Crypto endpoint says not configured:** add `COINGECKO_API_KEY` in Netlify environment variables and redeploy.
- **Crypto rate limit:** wait and retry; CoinGecko Demo quotas apply. The function cache is per serverless instance.
- **TradingView charts blank:** check network access, content blockers, browser compatibility and TradingView service availability.
- **PDF is blank:** use the Print / Save PDF button after selecting a report; wait for the print layout to render and choose Save as PDF.
- **Netlify site pauses:** inspect monthly credit usage; Free has a hard limit and may pause until the next billing cycle.

## 10. Production security checklist

- Use a private GitHub repository; keep `.env` and client data out of Git.
- Disable public Supabase sign-ups and use MFA for advisor accounts.
- Never use a Supabase service-role key in browser code.
- Review RLS policies and database access before onboarding real clients.
- Restrict Netlify environment-variable access to trusted administrators.
- Set up independent, encrypted database backups and test restore procedures.
- Add audit logging, client consent, retention/deletion policy, incident response, privacy notices and legal/compliance review before real client use.
- This build is an advisor-operated reporting tool, not a regulated custodian, broker, portfolio accounting system or client portal. No compliance certification is implied.
