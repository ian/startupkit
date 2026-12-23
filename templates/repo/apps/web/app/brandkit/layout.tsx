import type { Metadata } from "next";

// Public by design — everything here is directory-submission collateral.
// Kept noindex (meta + X-Robots-Tag + robots.txt) and unlinked from the nav,
// footer, and sitemap so it never competes with product pages in search.
export const metadata: Metadata = {
  title: "Brand kit",
  robots: { index: false, follow: false },
};

export default function BrandKitLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
