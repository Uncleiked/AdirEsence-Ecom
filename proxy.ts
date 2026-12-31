import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher([
  "/admin(.*)",
  "/insights(.*)",
  "/tailors(.*)",
  "/shop/checkout(.*)",
  "/shop/orders(.*)",
  "/shop/success(.*)",
  "/shop/declined(.*)",
]);

const withClerk = clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

// These pages use client-side account controls and public Sanity data only.
// Keep middleware on server actions, Clerk handshakes and all private routes.
const cataloguePath =
  /^\/(?:(?:shop(?:\/products\/[^/]+)?|adire(?:\/(?:kampala|modern-fashion))?)\/?|robots\.txt|sitemap\.xml)?$/;

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  const { pathname, searchParams } = req.nextUrl;
  if (pathname === "/api/visits" && req.method === "POST")
    return NextResponse.next();
  if (
    (req.method === "GET" || req.method === "HEAD") &&
    cataloguePath.test(pathname) &&
    !Array.from(searchParams.keys()).some((key) => key.startsWith("__clerk"))
  )
    return NextResponse.next();
  return withClerk(req, event);
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
