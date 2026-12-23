import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getSession } from "@/lib/session";
import { getUserPlan } from "@/lib/billing-server";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/signin");
  const t = await getTranslations("dashboard");
  const plan = await getUserPlan(session.userId);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-6 py-16">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <SignOutButton />
      </header>
      <section className="rounded-xl border p-6">
        <p className="text-lg font-medium">{t("welcome", { name: session.name })}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("signedInAs", { email: session.email })}
        </p>
        <p className="mt-4 text-sm">
          Plan: <span className="font-medium">{plan.plan}</span>
          {plan.isTrial ? ` · trial, ${plan.trialDaysLeft ?? 0} days left` : ""}
        </p>
      </section>
      <footer className="flex gap-3">
        <Button asChild variant="outline">
          <Link href="/settings">Settings</Link>
        </Button>
      </footer>
    </main>
  );
}
