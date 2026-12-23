import { describe, expect, it } from "vitest";
import {
  formatCents,
  formatPrice,
  isPlanActive,
  isTrialExpired,
  trialDaysLeft,
  type TrialSubscription,
} from "./billing";

describe("formatCents", () => {
  it("formats whole dollars without decimals", () => {
    // Pro is $39/mo — keep the canonical scaffold price in the fixture.
    expect(formatCents(3900)).toBe("$39");
  });
  it("keeps decimals for non-whole dollars", () => {
    expect(formatCents(1050)).toBe("$10.50");
  });
});

describe("formatPrice", () => {
  it("suffixes by interval", () => {
    expect(formatPrice(1000, "month")).toBe("$10/mo");
    expect(formatPrice(10000, "year")).toBe("$100/yr");
  });
});

describe("isPlanActive", () => {
  it("treats active and trialing as active", () => {
    expect(isPlanActive("active")).toBe(true);
    expect(isPlanActive("trialing")).toBe(true);
    expect(isPlanActive("canceled")).toBe(false);
    expect(isPlanActive("past_due")).toBe(false);
  });
});

describe("trial helpers", () => {
  const trial = (endMs: number | null): TrialSubscription => ({
    status: "trialing",
    plan_type: "pro",
    stripe_subscription_id: null,
    current_period_end: endMs,
  });

  it("flags expired trials", () => {
    expect(isTrialExpired(trial(Date.now() - 1000))).toBe(true);
    expect(isTrialExpired(trial(Date.now() + 86_400_000))).toBe(false);
    expect(isTrialExpired(trial(null))).toBe(false);
  });

  it("counts days left", () => {
    expect(trialDaysLeft(trial(Date.now() + 3 * 86_400_000))).toBe(3);
    expect(trialDaysLeft(trial(null))).toBeNull();
  });
});
