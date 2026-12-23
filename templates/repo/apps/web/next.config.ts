import path from "node:path";
import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import createNextIntlPlugin from "next-intl/plugin";

// Points next-intl at our request config. Cookie-based locale selection
// (no `app/[locale]` routing), so this plugin only wires the request config.
const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // /brandkit (brand kit) is public but must never be indexed. This header is
  // belt-and-suspenders alongside robots.txt and the page's noindex meta: it
  // covers crawlers that ignore robots.txt and link-preview bots.
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/brandkit", headers: noindex },
      { source: "/brandkit/:path*", headers: noindex },
    ];
  },
  // Pin the monorepo root so dev servers in git worktrees don't resolve to the
  // primary checkout's lockfile.
  turbopack: { root: path.join(__dirname, "../..") },
  // Server-only auth packages: load via Node require instead of bundling, which
  // avoids bundler mis-resolving kysely's dual CJS/ESM entry.
  serverExternalPackages: [
    "better-auth",
    "@better-auth/core",
    "@better-auth/kysely-adapter",
    "kysely",
  ],
};

// Exposes Cloudflare bindings (D1, email) to `next dev` via miniflare.
if (process.env.NODE_ENV !== "production") {
  initOpenNextCloudflareForDev({
    configPath: "wrangler.next-dev.jsonc",
  });
}

export default withNextIntl(nextConfig);
