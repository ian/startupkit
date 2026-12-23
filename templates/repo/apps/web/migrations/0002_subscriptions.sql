-- Subscription and billing schema. One paid plan ("pro"); free otherwise.

-- Stripe customer mapping
CREATE TABLE IF NOT EXISTS stripe_customers (
  user_id TEXT PRIMARY KEY,
  stripe_customer_id TEXT UNIQUE NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE
);

-- Active subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  stripe_subscription_id TEXT UNIQUE,
  -- plan_type: 'free' | 'pro'
  plan_type TEXT NOT NULL DEFAULT 'free',
  -- status: 'active' | 'canceled' | 'past_due' | 'incomplete' | 'trialing'
  status TEXT NOT NULL DEFAULT 'active',
  -- Current billing period bounds (unix ms)
  current_period_start INTEGER,
  current_period_end INTEGER,
  -- When the user requested cancel (null = not canceled)
  canceled_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions (user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe ON subscriptions (stripe_subscription_id);
