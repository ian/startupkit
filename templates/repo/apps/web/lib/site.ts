// Product identity — the single source of truth for the name, domain, and
// positioning copy used by site metadata (app/layout.tsx), the brand kit
// (app/brandkit), and the asset generator (scripts/brandkit-assets.mjs).
//
// Keep this file dependency-free: it is imported by a bun script outside Next.
//
// The values below describe StartupKit itself. When scaffolding a new product,
// replace every field with the new product's facts FIRST, then rewrite the long
// descriptions in app/brandkit/page.tsx and run `bun run brandkit:assets`.

import en from "../i18n/messages/en.json";

export const SITE = {
  /** Product name — also the OG siteName and the title template suffix. */
  name: "StartupKit",
  /** Canonical production origin, no trailing slash. */
  url: "https://startupkit.example",
  /** The H1 of the marketing site (kept in sync with i18n `home.title`). */
  headline: en.home.title,
  /** Muted tail of the H1, rendered after the headline (empty string if none). */
  headlineAccent: en.home.titleAccent,
  /** One sentence: what + for whom + the differentiator. Doubles as the meta description. */
  oneLiner:
    "A SaaS starter, local CLI, and agent skills for building and launching a product.",
  /** ≤10 words. Used for 10words.io-style directories. */
  tagline: "A SaaS starter for your next idea.",
  /** ≤60 characters. Used where directories cap the short description. */
  short: "A SaaS starter and local CLI for your next product.",
  /** Directory category, e.g. "Developer tools / SaaS boilerplate". */
  category: "Developer tools / SaaS boilerplate",
  /** Free / paid / freemium — only what is true today. */
  model: "Source available on GitHub",
  /** Where it runs. */
  platform: "CLI, GitHub template, and agent skills",
  /** Path where a new user signs up or signs in. */
  signupPath: "/signin",
  /** Brand accent color, sampled from the mark in public/favicon.svg. Used for the OG glow. */
  brandColor: "#417dff",
  /** Social handles — add only once the accounts exist. */
  socials: {
    github: "https://github.com/ian/startupkit",
  } as Partial<Record<"x" | "github" | "linkedin", string>>,
  /**
   * Public surfaces captured as kit screenshots (`public/brandkit/screenshot-{name}.png`).
   * Pick populated, representative pages — thin examples make the product look empty.
   */
  surfaces: [
    { name: "home", path: "/", title: "Home", note: "Hero + primary CTA" },
    { name: "signin", path: "/signin", title: "Sign in", note: "Email OTP sign-in flow" },
  ],
} as const;

export type SiteSurface = (typeof SITE.surfaces)[number];
