import { NextRequest } from "next/server";
import type Stripe from "stripe";
import { getStripe, planForPriceId, stripeWebhookCrypto } from "@/lib/stripe";
import type { SubscriptionStatus } from "@/lib/billing";
import { findUserIdByStripeCustomer, upsertSubscription } from "@/lib/billing-db";

export const dynamic = "force-dynamic";

function toMillis(seconds: number | null | undefined): number | null {
  return typeof seconds === "number" ? seconds * 1000 : null;
}

// Period bounds migrated onto the subscription item in recent Stripe API
// versions; fall back to the subscription itself for older payloads.
function periodBounds(sub: Stripe.Subscription): {
  start: number | null;
  end: number | null;
} {
  const item = sub.items?.data?.[0] as
    | (Stripe.SubscriptionItem & {
        current_period_start?: number;
        current_period_end?: number;
      })
    | undefined;
  const legacy = sub as unknown as {
    current_period_start?: number;
    current_period_end?: number;
  };
  return {
    start: toMillis(item?.current_period_start ?? legacy.current_period_start),
    end: toMillis(item?.current_period_end ?? legacy.current_period_end),
  };
}

async function resolveUserId(
  customerId: string | null,
  metadataUserId: string | null | undefined,
): Promise<string | null> {
  if (metadataUserId) return metadataUserId;
  if (customerId) return findUserIdByStripeCustomer(customerId);
  return null;
}

async function syncSubscription(sub: Stripe.Subscription): Promise<void> {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const userId = await resolveUserId(customerId, sub.metadata?.userId);
  if (!userId) {
    console.warn(`[stripe] no user for subscription ${sub.id} (customer ${customerId})`);
    return;
  }

  const item = sub.items?.data?.[0];
  const plan = planForPriceId(item?.price?.id);
  const { start, end } = periodBounds(sub);
  const status = sub.status as SubscriptionStatus;
  const canceledAt = toMillis(sub.canceled_at);

  await upsertSubscription({
    userId,
    stripeSubscriptionId: sub.id,
    planType: plan,
    status,
    currentPeriodStart: start,
    currentPeriodEnd: end,
    canceledAt,
  });
}

export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "Webhook not configured" }, { status: 503 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Missing signature" }, { status: 400 });

  const payload = await request.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      payload,
      signature,
      secret,
      undefined,
      stripeWebhookCrypto,
    );
  } catch (err) {
    console.error("[stripe] signature verification failed:", err);
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const checkout = event.data.object as Stripe.Checkout.Session;
        if (checkout.subscription) {
          const subId =
            typeof checkout.subscription === "string"
              ? checkout.subscription
              : checkout.subscription.id;
          const sub = await stripe.subscriptions.retrieve(subId);
          await syncSubscription(sub);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await syncSubscription(event.data.object as Stripe.Subscription);
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error(`[stripe] handler error for ${event.type}:`, err);
    return Response.json({ error: "Handler error" }, { status: 500 });
  }

  return Response.json({ received: true });
}
