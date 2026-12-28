import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/**
 * Server-side auth guard for every dashboard route.
 *
 * The client session store can briefly hold a stale null right after
 * login (navbar already shows the user while the guard sees no
 * session), which bounced signed-in users back to /login. Checking
 * the session cookie on the server is deterministic.
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent("/dashboard/user")}`);
  }

  return <>{children}</>;
}
