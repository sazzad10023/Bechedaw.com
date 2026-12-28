import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSessionState, hasSessionCookie } from "@/lib/server-session";

/**
 * Server-side auth guard for checkout. See dashboard/layout.tsx for why
 * the check runs on the server instead of trusting the client session
 * store, and why a failed session lookup falls back to the cookie.
 */
export default async function CheckoutLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ listingId: string }>;
}) {
  const { listingId } = await params;
  const requestHeaders = await headers();
  const result = await getServerSessionState(requestHeaders);

  if (
    result.state === "signed-out" ||
    (result.state === "unknown" && !hasSessionCookie(requestHeaders))
  ) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/checkout/${listingId}`)}`);
  }

  return <>{children}</>;
}
