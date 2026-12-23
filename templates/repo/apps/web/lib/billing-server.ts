// Effective-plan resolution for a user. Reads the subscriptions table written
// by the Stripe webhook; everything falls back to free.
import {
  isPlanActive,
  isTrialExpired,
  isTrialing,
  trialDaysLeft,
  type PlanType,
  type SubscriptionStatus,
} from "@/lib/billing";
import {
  getActiveSubscription,
  getStripeCustomerId,
  upsertStripeCustomer,
  getUserProfile,
  type SubscriptionRow,
} from "@/lib/billing-db";
import { getStripe } from "@/lib/stripe";

export interface UserPlan {
  plan: PlanType;
  status: SubscriptionStatus;
  currentPeriodEnd: number | null;
  cancelAtPeriodEnd: boolean;
  isTrial: boolean;
  trialEndsAt: number | null;
  trialDaysLeft: number | null;
}

// Effective plan = the subscription's plan while it's active/trialing, else Free.
// Expired reverse trials (no-card, stripe_subscription_id=null) fall back to Free.
function effectivePlan(sub: SubscriptionRow | null): {
  plan: PlanType;
  status: SubscriptionStatus;
  isTrial: boolean;
  trialEndsAt: number | null;
  trialDaysLeft: number | null;
} {
  if (sub && isTrialExpired(sub)) {
    return {
      plan: "free",
      status: "active",
      isTrial: false,
      trialEndsAt: sub.current_period_end,
      trialDaysLeft: 0,
    };
  }
  if (sub && isPlanActive(sub.status) && sub.plan_type !== "free") {
    const onTrial = isTrialing(sub);
    return {
      plan: sub.plan_type,
      status: sub.status,
      isTrial: onTrial,
      trialEndsAt: onTrial ? sub.current_period_end : null,
      trialDaysLeft: onTrial ? trialDaysLeft(sub) : null,
    };
  }
  return {
    plan: "free",
    status: sub?.status ?? "active",
    isTrial: false,
    trialEndsAt: null,
    trialDaysLeft: null,
  };
}

export async function getUserPlan(userId: string): Promise<UserPlan> {
  const sub = await getActiveSubscription(userId);
  const { plan, status, isTrial, trialEndsAt, trialDaysLeft: daysLeft } =
    effectivePlan(sub);
  return {
    plan,
    status,
    currentPeriodEnd: sub?.current_period_end ?? null,
    cancelAtPeriodEnd: Boolean(sub?.canceled_at) && isPlanActive(status),
    isTrial,
    trialEndsAt,
    trialDaysLeft: daysLeft,
  };
}

// Resolve the user's Stripe customer, creating (and persisting) one on first
// checkout. The userId is stamped in metadata so webhooks can map back even if
// our customer row is somehow missing.
export async function getOrCreateStripeCustomer(userId: string): Promise<string> {
  const existing = await getStripeCustomerId(userId);
  if (existing) return existing;
  const profile = await getUserProfile(userId);
  const stripe = getStripe();
  const customer = await stripe.customers.create({
    email: profile?.email,
    name: profile?.name,
    metadata: { userId },
  });
  await upsertStripeCustomer(userId, customer.id);
  return customer.id;
}
