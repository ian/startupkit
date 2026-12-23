import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/lib/session";
import { getUserPlan } from "@/lib/billing-server";
import { isStripeConfigured } from "@/lib/stripe";
import { BillingButtons } from "@/components/billing/billing-buttons";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect("/signin");
  const plan = await getUserPlan(session.userId);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-8 px-6 py-16">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">{session.email}</p>
      </header>
      <section className="rounded-xl border p-6">
        <h2 className="text-base font-medium">Billing</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Current plan: <span className="font-medium">{plan.plan}</span>
          {plan.cancelAtPeriodEnd ? " (cancels at period end)" : ""}
        </p>
        {isStripeConfigured() ? (
          <div className="mt-4">
            <BillingButtons plan={plan.plan} />
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            Billing is not configured. Set STRIPE_SECRET_KEY + price IDs to enable checkout.
          </p>
        )}
      </section>
    </main>
  );
}
