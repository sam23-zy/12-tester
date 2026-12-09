import { NextResponse, type NextRequest } from "next/server";

/**
 * Once the site has its own domain (NEXT_PUBLIC_SITE_URL set to it), visits to the old
 * *.onrender.com address are sent there with a permanent redirect, so Google moves its
 * index to the new domain instead of seeing two copies of the site.
 *
 * /api/* is never redirected: scheduled jobs (cron-job.org) and the admin app keep working
 * on either address, and a redirect could drop their Authorization header.
 */
const canonical = (() => {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/^["']|["']$/g, "") ?? "";
  try {
    const url = new URL(raw);
    return /\.onrender\.com$/i.test(url.hostname) || url.hostname === "localhost" ? null : url;
  } catch {
    return null;
  }
})();

export function proxy(request: NextRequest) {
  if (!canonical) return NextResponse.next();
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(":")[0];
  if (!/\.onrender\.com$/i.test(host)) return NextResponse.next();
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();

  const target = new URL(request.nextUrl.pathname + request.nextUrl.search, canonical.origin);
  return NextResponse.redirect(target, 301);
}

export const config = {
  // Pages and files, but not API routes or Next's own build assets.
  matcher: ["/((?!api/|_next/).*)"],
};
