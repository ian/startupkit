// Subscription/billing queries on D1. Rows are written by the Stripe webhook
// (lib/billing-server + app/api/stripe/webhook).
import { getDb } from "./db";

export interface SubscriptionRow {
  id: string;
  user_id: string;
  stripe_subscription_id: string | null;
  plan_type: "free" | "pro";
  status: "active" | "trialing" | "canceled" | "past_due" | "incomplete";
  current_period_start: number | null;
  current_period_end: number | null;
  canceled_at: number | null;
  created_at: number;
  updated_at: number;
}

export async function getActiveSubscription(
  userId: string,
): Promise<SubscriptionRow | null> {
  const db = await getDb();
  return db
    .prepare(
      `SELECT * FROM subscriptions WHERE user_id = ?
       ORDER BY updated_at DESC LIMIT 1`,
    )
    .bind(userId)
    .first<SubscriptionRow>();
}

export async function getSubscriptionByStripeId(
  stripeSubscriptionId: string,
): Promise<SubscriptionRow | null> {
  const db = await getDb();
  return db
    .prepare("SELECT * FROM subscriptions WHERE stripe_subscription_id = ?")
    .bind(stripeSubscriptionId)
    .first<SubscriptionRow>();
}

export interface UpsertSubscriptionInput {
  userId: string;
  stripeSubscriptionId: string;
  planType: "free" | "pro";
  status: SubscriptionRow["status"];
  currentPeriodStart: number | null;
  currentPeriodEnd: number | null;
  canceledAt: number | null;
}

// Idempotent upsert keyed on the Stripe subscription id. Returns whether this
// call transitioned the row into an active/trialing state for the first time
// (used by the webhook to fire "subscription started" analytics once).
export async function upsertSubscription(
  input: UpsertSubscriptionInput,
): Promise<{ newlyStarted: boolean }> {
  const db = await getDb();
  const now = Date.now();
  const existing = await getSubscriptionByStripeId(input.stripeSubscriptionId);
  const newlyStarted =
    !existing ||
    (existing.status !== "active" &&
      existing.status !== "trialing" &&
      (input.status === "active" || input.status === "trialing"));

  if (existing) {
    await db
      .prepare(
        `UPDATE subscriptions
         SET plan_type = ?, status = ?, current_period_start = ?,
             current_period_end = ?, canceled_at = ?, updated_at = ?
         WHERE id = ?`,
      )
      .bind(
        input.planType,
        input.status,
        input.currentPeriodStart,
        input.currentPeriodEnd,
        input.canceledAt,
        now,
        existing.id,
      )
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO subscriptions
           (id, user_id, stripe_subscription_id, plan_type, status,
            current_period_start, current_period_end, canceled_at,
            created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        input.userId,
        input.stripeSubscriptionId,
        input.planType,
        input.status,
        input.currentPeriodStart,
        input.currentPeriodEnd,
        input.canceledAt,
        now,
        now,
      )
      .run();
  }
  return { newlyStarted };
}

export async function getStripeCustomerId(
  userId: string,
): Promise<string | null> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT stripe_customer_id FROM stripe_customers WHERE user_id = ?")
    .bind(userId)
    .first<{ stripe_customer_id: string }>();
  return row?.stripe_customer_id ?? null;
}

export async function upsertStripeCustomer(
  userId: string,
  stripeCustomerId: string,
): Promise<void> {
  const db = await getDb();
  await db
    .prepare(
      `INSERT INTO stripe_customers (user_id, stripe_customer_id, created_at)
       VALUES (?, ?, ?)
       ON CONFLICT (user_id) DO UPDATE SET stripe_customer_id = excluded.stripe_customer_id`,
    )
    .bind(userId, stripeCustomerId, Date.now())
    .run();
}

export async function findUserIdByStripeCustomer(
  customerId: string,
): Promise<string | null> {
  const db = await getDb();
  const row = await db
    .prepare("SELECT user_id FROM stripe_customers WHERE stripe_customer_id = ?")
    .bind(customerId)
    .first<{ user_id: string }>();
  return row?.user_id ?? null;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const db = await getDb();
  return db
    .prepare("SELECT id, name, email FROM user WHERE id = ?")
    .bind(userId)
    .first<UserProfile>();
}
