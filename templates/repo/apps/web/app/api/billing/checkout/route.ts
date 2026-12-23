import { NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { getOrCreateStripeCustomer } from "@/lib/billing-server";
import {
  type BillingInterval,
  type PlanType,
} from "@/lib/billing";
import {
  getStripe,
  isStripeConfigured,
  checkoutErrorMessage,
  missingStripePriceEnvVars,
  priceIdForPlan,
} from "@/lib/stripe";
import { BETTER_AUTH_URL } from "@/lib/urls";

export const dynamic = "force-dynamic";

interface CheckoutBody {
  plan?: PlanType;
  interval?: BillingInterval;
  returnTo?: string;
}

// Only allow same-origin relative return paths.
function safeReturnPath(raw?: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/settings";
  return raw;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

    if (!isStripeConfigured()) {
      return Response.json({ error: "Billing is not configured" }, { status: 503 });
    }

    const missingPrices = missingStripePriceEnvVars();
    if (missingPrices.length > 0) {
      return Response.json(
        { error: `Billing is not fully configured (missing ${missingPrices.join(", ")})` },
        { status: 503 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as CheckoutBody;
    const plan = body.plan;
    if (plan !== "pro") {
      return Response.json({ error: "Invalid plan" }, { status: 400 });
    }
    const interval: BillingInterval = body.interval === "month" ? "month" : "year";

    const stripe = getStripe();
    const customerId = await getOrCreateStripeCustomer(session.userId);

    const returnPath = safeReturnPath(body.returnTo);
    const base = BETTER_AUTH_URL.replace(/\/$/, "");
    const cancelUrl = `${base}${returnPath}?checkout=canceled`;
    const successUrl = `${base}${returnPath}?upgraded=1`;

    const checkout = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: session.userId,
      line_items: [{ price: priceIdForPlan(plan, interval), quantity: 1 }],
      allow_promotion_codes: true,
      success_url: successUrl,
      cancel_url: cancelUrl,
      subscription_data: {
        metadata: { userId: session.userId, plan, interval },
      },
      metadata: { userId: session.userId, plan, interval },
    });

    if (!checkout.url) {
      return Response.json({ error: "Could not start checkout" }, { status: 502 });
    }

    return Response.json({ url: checkout.url });
  } catch (error) {
    console.error("[billing] checkout failed:", error);
    return Response.json({ error: checkoutErrorMessage(error) }, { status: 500 });
  }
}
