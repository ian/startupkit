import { NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { getStripeCustomerId } from "@/lib/billing-db";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { BETTER_AUTH_URL } from "@/lib/urls";

export const dynamic = "force-dynamic";

interface PortalBody {
  returnTo?: string;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

    if (!isStripeConfigured()) {
      return Response.json({ error: "Billing is not configured" }, { status: 503 });
    }

    const body = (await request.json().catch(() => ({}))) as PortalBody;
    const raw = body.returnTo;
    const returnPath =
      raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/settings";
    const returnUrl = `${BETTER_AUTH_URL.replace(/\/$/, "")}${returnPath}`;

    const customerId = await getStripeCustomerId(session.userId);
    if (!customerId)
      return Response.json({ error: "No billing account yet" }, { status: 404 });

    const stripe = getStripe();
    const portal = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });
    return Response.json({ url: portal.url });
  } catch (error) {
    console.error("[billing] portal failed:", error);
    return Response.json({ error: "Could not open billing portal" }, { status: 500 });
  }
}
