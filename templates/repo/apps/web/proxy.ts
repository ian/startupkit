import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  // Force HTTPS when the edge reports plain HTTP (Cloudflare / proxies set
  // this). Skip localhost so `next dev` is unaffected.
  const proto = request.headers.get("x-forwarded-proto");
  const host = request.headers.get("host") ?? "";
  if (proto === "http" && !host.startsWith("localhost") && !host.startsWith("127.0.0.1")) {
    const httpsUrl = request.nextUrl.clone();
    httpsUrl.protocol = "https:";
    return NextResponse.redirect(httpsUrl, 301);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|woff2?)$).*)",
  ],
};
