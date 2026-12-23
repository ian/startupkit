# startupkit template repo

Blank SaaS starter: **Next.js 16 + Cloudflare Workers (OpenNext) + better-auth + D1 + Stripe + shadcn/Tailwind 4 + React Email.**

Init a new project from it:

```bash
npx degit ian/startupkit/templates/repo my-app
cd my-app
bun install
```

## What's wired up

| Piece | Where | Notes |
| --- | --- | --- |
| Next.js App Router | `apps/web/app` | Home, sign-in (email OTP), dashboard, settings |
| Brand kit | `apps/web/app/brandkit`, `lib/site.ts`, `scripts/brandkit-assets.mjs` | `/brandkit`: paste-ready directory copy, brand assets, submission tracker. Public by URL, noindex (meta + `X-Robots-Tag` + robots.txt). `bun run brandkit:assets` regenerates logos/OG/social banners (X, LinkedIn, Facebook, YouTube — each inside its safe zone)/screenshots via Chrome headless |
| Auth (better-auth) | `lib/auth.ts`, `app/api/auth/[...all]` | Email OTP + optional Google OAuth, sessions on D1 |
| Postgres-free DB | `apps/web/migrations` | Cloudflare D1 (SQLite), versioned migrations |
| Stripe billing | `lib/billing*.ts`, `app/api/billing`, `app/api/stripe/webhook` | One "pro" plan, monthly/yearly, checkout + customer portal + webhook sync |
| Transactional email | `lib/email.ts`, `emails/` | Cloudflare Email Workers binding, React Email templates, `bun run dev:emails` preview |
| i18n | `i18n/` | next-intl, cookie-based locale (en only by default) |
| UI | `components/ui` | shadcn conventions (new-york), Tailwind 4 |
| E2E tests | `apps/web/e2e.config.ts`, `apps/web/tests/*.e2e.ts`, `scripts/e2e-start.mjs` | Browser tests on **tester.army e2e** (Playwright under the hood); `bun run test:e2e` |
| Deploy | `bun run deploy` | OpenNext → Cloudflare Worker, versioned deploy |

## Setup (first run)

1. **Cloudflare D1**
   ```bash
   cd apps/web
   bunx wrangler d1 create startupkit-db
   # put the returned database_id in wrangler.jsonc + wrangler.next-dev.jsonc
   ```

2. **Secrets**
   ```bash
   cd apps/web
   cp .env.example .env.local       # local dev (next dev)
   cp .dev.vars.example .dev.vars   # local dev (wrangler/miniflare)
   # BETTER_AUTH_SECRET must match in both files:
   openssl rand -base64 32

   # deployed environments:
   bunx wrangler secret put BETTER_AUTH_SECRET
   ```

3. **Migrate + run**
   ```bash
   bun install          # repo root
   bun run migrate      # applies migrations/*.sql to local D1
   bun run dev          # next dev on :3000, react-email preview on :3001
   ```

4. **Stripe (optional)** — create one recurring product ("Pro") with monthly +
   yearly prices, set `STRIPE_PRICE_PRO_MONTHLY` / `STRIPE_PRICE_PRO_YEARLY` /
   `STRIPE_WEBHOOK_SECRET` in `.env.local`, and point a webhook at
   `https://<your-worker>/api/stripe/webhook` for
   `checkout.session.completed` + `customer.subscription.*`.

5. **Email (optional)** — verify a sending domain in Cloudflare and add the
   Email Workers binding (already declared as `EMAIL` in both wrangler configs).
   Without it, sends log to the console so flows still work locally.

## Test

Unit tests (vitest) and end-to-end tests (**tester.army e2e**, Playwright under
the hood) are separate:

```bash
bun run test                              # vitest — unit tests under apps/web/lib, app, emails
bunx @e2e-dev/web install chromium        # one-time browser download
bun run test:e2e                          # boots the local stack (D1 migrate + next dev), runs e2e
```

`test:e2e` starts the app on its own port (:3100) via `scripts/e2e-start.mjs`,
so it never collides with a running `bun run dev`. Set `APP_URL` to run the
suite against a deployed origin instead. The baseline suite covers the public
surfaces (home, sign-in, dashboard redirect, `/brandkit`); it is deterministic
with no model calls. Add `agents.default.model` to `e2e.config.ts` to write
agentic steps — see `npx e2e guide`. CI runs it in
`.github/workflows/e2e.yml`.

## Deploy

```bash
bun run deploy        # build + upload + shift traffic to 100%
bun run migrate:remote # apply pending migrations to prod D1
```

Once `.github/workflows/deploy.yml` can run (set `CLOUDFLARE_API_TOKEN` +
`CLOUDFLARE_ACCOUNT_ID` as GitHub Actions secrets), every push to `main`
deploys automatically: pending D1 migrations apply first, then the new worker
version ships.

## Rename it

Search-and-replace `startupkit` (package names, wrangler worker/db names) and
`yourdomain.com` (`lib/urls.ts`, `lib/email.ts`, `wrangler.jsonc` routes) with
your product name and domain.

Then rebrand the brand kit, which ships describing StartupKit itself:
`apps/web/lib/site.ts` (facts — also drives `<meta description>` + OG tags),
`apps/web/app/brandkit/page.tsx` (long descriptions + tracker), swap
`public/favicon.svg`, and run `bun run brandkit:assets`.
