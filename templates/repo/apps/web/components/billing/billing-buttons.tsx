"use client";

import { useState } from "react";
import type { PlanType } from "@/lib/billing";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function BillingButtons({ plan }: { plan: PlanType }) {
  const [loading, setLoading] = useState<string | null>(null);

  async function startCheckout(interval: "month" | "year") {
    setLoading(interval);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: "pro", interval, returnTo: "/settings" }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      console.error(data.error ?? "Could not start checkout");
    } finally {
      setLoading(null);
    }
  }

  async function openPortal() {
    setLoading("portal");
    try {
      const res = await fetch("/api/billing/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnTo: "/settings" }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      console.error(data.error ?? "Could not open portal");
    } finally {
      setLoading(null);
    }
  }

  if (plan === "pro") {
    return (
      <Button variant="outline" onClick={openPortal} disabled={loading !== null}>
        {loading === "portal" ? <Spinner /> : null}
        Manage subscription
      </Button>
    );
  }

  return (
    <div className="flex gap-2">
      <Button onClick={() => startCheckout("year")} disabled={loading !== null}>
        {loading === "year" ? <Spinner /> : null}
        Upgrade (yearly)
      </Button>
      <Button
        variant="outline"
        onClick={() => startCheckout("month")}
        disabled={loading !== null}
      >
        {loading === "month" ? <Spinner /> : null}
        Monthly
      </Button>
    </div>
  );
}
