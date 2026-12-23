import type { MetadataRoute } from "next";

// /brandkit is submission collateral — public but unlisted. Block crawlers at the
// robots level in addition to the page's noindex meta + X-Robots-Tag header.
// If you add a sitemap.ts, leave /brandkit out of it.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/brandkit", "/brandkit/", "/api/"],
    },
  };
}
