// Cloudflare bindings available to the app (Next route handlers via OpenNext,
// and the production worker). Keep in sync with wrangler.jsonc. Regenerate
// bindings with `bun run cf-typegen` after changing wrangler.jsonc.
interface EmailMessage {
  to: string;
  from: string;
  subject: string;
  html?: string;
  text?: string;
  /** Reply-To address (string or { email, name }). */
  replyTo?: string | { email: string; name?: string };
}

// Cloudflare Email Service sending binding (beta). Optional so the app still
// builds/runs before the sending domain is verified.
interface EmailSendBinding {
  send(message: EmailMessage): Promise<void>;
}

interface CloudflareEnv {
  DB: D1Database;
  // better-auth signing secret. Mirrored here (not just process.env) because
  // ctx.waitUntil responders run where process.env is unset in `next dev`;
  // getAuth falls back to this binding.
  BETTER_AUTH_SECRET?: string;
  ASSETS: Fetcher;
  EMAIL?: EmailSendBinding;
}
