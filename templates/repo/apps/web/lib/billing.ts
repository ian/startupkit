// Billing & subscription utilities. One paid plan ("pro") with monthly/yearly
// billing; free tier for everyone else. Adjust constants + price env vars to
// match your Stripe products.

export type PlanType = "free" | "pro";
export type BillingInterval = "month" | "year";
export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "canceled"
  | "past_due"
  | "incomplete";

export function isPlanActive(status: SubscriptionStatus): boolean {
  return status === "active" || status === "trialing";
}

export const TRIAL_DAYS = 14;
export const REFUND_DAYS = 30;
export const DAY_MS = 24 * 60 * 60 * 1000;

export function formatCents(cents: number): string {
  const dollars = cents / 100;
  return dollars % 1 === 0 ? `$${dollars.toFixed(0)}` : `$${dollars.toFixed(2)}`;
}

export function formatPrice(
  cents: number,
  interval: BillingInterval | "year" | "month",
): string {
  const suffix = interval === "year" ? "yr" : "mo";
  return `${formatCents(cents)}/${suffix}`;
}

// Minimal shape for trial helpers (matches SubscriptionRow fields we read).
export interface TrialSubscription {
  status: SubscriptionStatus;
  plan_type: PlanType;
  stripe_subscription_id: string | null;
  current_period_end: number | null;
}

// Reverse trial: no-card pro access stored as status=trialing,
// stripe_subscription_id=null. Flip to paid-only trials by deleting this.
export function isSyntheticTrial(sub: TrialSubscription | null | undefined): boolean {
  return sub?.status === "trialing" && sub.stripe_subscription_id === null;
}

export function isTrialExpired(
  sub: TrialSubscription | null | undefined,
  now = Date.now(),
): boolean {
  if (!sub || sub.status !== "trialing") return false;
  if (sub.current_period_end == null) return false;
  return sub.current_period_end < now;
}

export function trialDaysLeft(
  sub: TrialSubscription | null | undefined,
  now = Date.now(),
): number | null {
  if (!sub || sub.status !== "trialing" || sub.current_period_end == null) return null;
  if (sub.current_period_end <= now) return 0;
  return Math.ceil((sub.current_period_end - now) / DAY_MS);
}

export function isTrialing(
  sub: TrialSubscription | null | undefined,
  now = Date.now(),
): boolean {
  return sub?.status === "trialing" && !isTrialExpired(sub, now);
}
