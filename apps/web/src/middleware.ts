import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_ROUTES = [
  "/",
  "/login",
  "/register",
  "/unauthorized",
  "/categories",
  "/about",
  "/contact",
  "/terms",
  "/api/auth",
];

const PROTECTED_PREFIXES = ["/dashboard", "/checkout", "/payment"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes and static assets
  if (
    PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(route + "/")) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/listings") ||
    pathname.startsWith("/api/categories") ||
    pathname.startsWith("/api/reviews/featured") ||
    pathname.startsWith("/api/health") ||
    pathname.startsWith("/api/ai") ||
    /\.(?:ico|png|jpg|jpeg|svg|gif|css|js|woff2?)$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  // Protected routes: check for BetterAuth session cookie
  if (PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    // BetterAuth sets "__Secure-better-auth.session_token" on HTTPS
    // (plain "better-auth.session_token" on http://localhost). Checking
    // any other name here bounces every signed-in user to /login.
    const sessionCookie =
      request.cookies.get("__Secure-better-auth.session_token") ||
      request.cookies.get("better-auth.session_token");
    if (!sessionCookie) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
