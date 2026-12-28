import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/**
 * Server-side auth guard for checkout. See dashboard/layout.tsx for why
 * the check runs on the server instead of trusting the client session
 * store, which can hold a stale null right after login.
 */
export default async function CheckoutLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ listingId: string }>;
}) {
  const { listingId } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/checkout/${listingId}`)}`);
  }

  return <>{children}</>;
}
