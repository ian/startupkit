// Outbound transactional email. Three providers — Cloudflare by default:
//
//   EMAIL_PROVIDER=cloudflare (default)  native Email Service binding, then the
//                                        Cloudflare REST API, then logging
//   EMAIL_PROVIDER=resend                RESEND_API_KEY
//   EMAIL_PROVIDER=postmark              POSTMARK_SERVER_TOKEN
//                                        (+ POSTMARK_MESSAGE_STREAM, default "outbound")
//
// If EMAIL_PROVIDER is unset, a configured key auto-selects that provider
// (Resend, then Postmark); otherwise Cloudflare is used. Swapping is a config
// change, not a code change — delivery vendors are your choice.
export const EMAIL_FROM = "hello@yourdomain.com";

export type EmailProvider = "cloudflare" | "resend" | "postmark";

export interface OutboundEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Optional From display, e.g. `Jane <hello@yourdomain.com>`. Defaults to EMAIL_FROM. */
  from?: string;
  /** Reply-To so recipients can write a person without changing From. */
  replyTo?: string | { email: string; name?: string };
}

interface ResolvedEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
  from: string;
  replyTo?: string | { email: string; name?: string };
}

type EmailEnv = Record<string, string | undefined>;

/** Explicit env wins; otherwise auto-detect a configured key; else Cloudflare. */
export function resolveEmailProvider(env: EmailEnv = process.env): EmailProvider {
  const explicit = env.EMAIL_PROVIDER?.toLowerCase();
  if (explicit === "cloudflare" || explicit === "resend" || explicit === "postmark") {
    return explicit;
  }
  if (env.RESEND_API_KEY) return "resend";
  if (env.POSTMARK_SERVER_TOKEN) return "postmark";
  return "cloudflare";
}

function replyToAddress(replyTo: ResolvedEmail["replyTo"]): string | undefined {
  if (!replyTo) return undefined;
  return typeof replyTo === "string" ? replyTo : replyTo.email;
}

async function sendViaResend(
  email: ResolvedEmail,
  env: EmailEnv,
): Promise<"sent" | "unconfigured"> {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) return "unconfigured";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: email.from,
      to: [email.to],
      subject: email.subject,
      text: email.text,
      html: email.html,
      ...(replyToAddress(email.replyTo) ? { reply_to: replyToAddress(email.replyTo) } : {}),
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`[email] resend send failed (${res.status}): ${body}`);
    throw new Error(`Email send failed: ${res.status}`);
  }
  return "sent";
}

async function sendViaPostmark(
  email: ResolvedEmail,
  env: EmailEnv,
): Promise<"sent" | "unconfigured"> {
  const token = env.POSTMARK_SERVER_TOKEN;
  if (!token) return "unconfigured";

  const res = await fetch("https://api.postmarkapp.com/email", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Postmark-Server-Token": token,
    },
    body: JSON.stringify({
      From: email.from,
      To: email.to,
      Subject: email.subject,
      TextBody: email.text,
      HtmlBody: email.html,
      MessageStream: env.POSTMARK_MESSAGE_STREAM ?? "outbound",
      ...(replyToAddress(email.replyTo) ? { ReplyTo: replyToAddress(email.replyTo) } : {}),
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`[email] postmark send failed (${res.status}): ${body}`);
    throw new Error(`Email send failed: ${res.status}`);
  }
  return "sent";
}

async function sendViaCloudflare(
  email: ResolvedEmail,
  binding?: EmailSendBinding,
): Promise<"sent" | "unconfigured"> {
  const payload: EmailMessage = {
    to: email.to,
    subject: email.subject,
    text: email.text,
    html: email.html,
    from: email.from,
    ...(email.replyTo ? { replyTo: email.replyTo } : {}),
  };

  if (binding) {
    try {
      await binding.send(payload);
      return "sent";
    } catch (err) {
      console.error(
        `[email] binding send failed for ${email.to}:`,
        err instanceof Error ? `${err.name}: ${err.message}` : String(err),
      );
    }
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.EMAIL_API_TOKEN;
  if (!accountId || !apiToken) return "unconfigured";

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`[email] send failed (${res.status}): ${body}`);
    throw new Error(`Email send failed: ${res.status}`);
  }
  return "sent";
}

export async function sendEmail(
  email: OutboundEmail,
  binding?: EmailSendBinding,
  env: EmailEnv = process.env,
): Promise<void> {
  const message: ResolvedEmail = { ...email, from: email.from ?? EMAIL_FROM };
  const provider = resolveEmailProvider(env);

  const result =
    provider === "resend"
      ? await sendViaResend(message, env)
      : provider === "postmark"
        ? await sendViaPostmark(message, env)
        : await sendViaCloudflare(message, binding);

  if (result === "unconfigured") {
    console.log(
      process.env.NODE_ENV !== "production"
        ? `[email] ${message.to} -> ${message.subject}`
        : `[email] Message not sent: ${provider} is not configured`,
    );
  }
}
