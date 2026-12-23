import Stripe from "stripe";
import type { BillingInterval, PlanType } from "./billing";

// Stripe runs inside Cloudflare Workers, which have no Node http module and no
// synchronous crypto. The fetch HTTP client and the SubtleCrypto provider are
// the Workers-safe equivalents, so every Stripe call must go through these.
let client: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  if (!client) {
    client = new Stripe(key, {
      apiVersion: Stripe.API_VERSION,
      httpClient: Stripe.createFetchHttpClient(),
    });
  }
  return client;
}

// Async, SubtleCrypto-backed signature verification — the only variant that
// works on Workers (the sync `constructEvent` needs Node crypto).
export const stripeWebhookCrypto = Stripe.createSubtleCryptoProvider();

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function missingStripePriceEnvVars(): string[] {
  const missing: string[] = [];
  if (!process.env.STRIPE_PRICE_PRO_MONTHLY) missing.push("STRIPE_PRICE_PRO_MONTHLY");
  if (!process.env.STRIPE_PRICE_PRO_YEARLY) missing.push("STRIPE_PRICE_PRO_YEARLY");
  return missing;
}

export function isStripeBillingReady(): boolean {
  return isStripeConfigured() && missingStripePriceEnvVars().length === 0;
}

export function checkoutErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) return "Could not start checkout.";
  const message = error.message;
  if (message.includes("test mode") && message.includes("live mode key")) {
    return "Billing is misconfigured: Stripe price IDs are for test mode but a live API key is set. Use matching test keys and prices in local dev.";
  }
  if (message.includes("live mode") && message.includes("test mode key")) {
    return "Billing is misconfigured: Stripe price IDs are for live mode but a test API key is set.";
  }
  if (message.includes("No such price")) {
    return "Billing is misconfigured: the Stripe price ID does not exist for this API key mode.";
  }
  if (message.includes("Missing Stripe price id")) {
    return "Billing is misconfigured: missing Stripe price for this plan and billing interval. Set STRIPE_PRICE_PRO_* env vars.";
  }
  return "Could not start checkout. Please try again.";
}

// Stripe Price IDs per plan + interval. Free has no price (no checkout).
export function priceIdForPlan(
  plan: Exclude<PlanType, "free">,
  interval: BillingInterval = "year",
): string {
  const id =
    interval === "month"
      ? process.env.STRIPE_PRICE_PRO_MONTHLY
      : process.env.STRIPE_PRICE_PRO_YEARLY;
  if (!id) throw new Error(`Missing Stripe price id for plan "${plan}" (${interval})`);
  return id;
}

// Reverse lookup so the webhook can map a Stripe line item back to our plan.
export function planForPriceId(priceId: string | null | undefined): PlanType {
  if (!priceId) return "free";
  const pro = [
    process.env.STRIPE_PRICE_PRO_MONTHLY,
    process.env.STRIPE_PRICE_PRO_YEARLY,
  ];
  if (pro.includes(priceId)) return "pro";
  return "free";
}
