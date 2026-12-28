import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSessionState, hasSessionCookie } from "@/lib/server-session";

/**
 * Server-side auth guard for every dashboard route.
 *
 * The client session store can briefly hold a stale null right after
 * login (navbar already shows the user while the guard sees no
 * session), which bounced signed-in users back to /login. Checking
 * the session cookie on the server is deterministic. If the session
 * lookup itself fails (idle MongoDB connection on a warm serverless
 * instance), fall back to the cookie the middleware already checked
 * instead of crashing the page; API routes still verify JWT + role.
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const result = await getServerSessionState(requestHeaders);

  if (
    result.state === "signed-out" ||
    (result.state === "unknown" && !hasSessionCookie(requestHeaders))
  ) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/dashboard/user")}`);
  }

  return <>{children}</>;
}
