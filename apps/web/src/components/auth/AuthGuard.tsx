"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Clock, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient, useSession } from "@/lib/auth-client";
import type { SellerStatus, UserRole } from "@/types";

interface SessionUserWithRole {
  id: string;
  name: string;
  email: string;
  role?: UserRole;
  sellerStatus?: SellerStatus | null;
}

interface AuthGuardProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  requireApprovedSeller?: boolean;
}

export function AuthGuard({
  children,
  allowedRoles,
  requireApprovedSeller = false,
}: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const [verified, setVerified] = useState(false);
  const verifyStarted = useRef(false);

  const user = session?.user as unknown as SessionUserWithRole | undefined;
  const userRole: UserRole = user?.role || "user";

  useEffect(() => {
    if (isPending) return;

    if (session) {
      if (allowedRoles && !allowedRoles.includes(userRole)) {
        router.replace("/unauthorized");
      }
      return;
    }

    if (verified || verifyStarted.current) return;
    verifyStarted.current = true;

    // The useSession store can hold a stale null right after login even
    // though the cookie is valid (navbar already shows the user). Ask
    // the server directly and only bounce to /login if it also says
    // there is no session.
    authClient
      .getSession()
      .then(({ data }) => {
        if (data?.session) {
          setVerified(true);
        } else {
          router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
        }
      })
      .catch(() => {
        router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      });
  }, [allowedRoles, isPending, pathname, router, session, userRole, verified]);

  // Keep private routes from flashing or redirecting while session restores on reload
  if (isPending || (!session && !verified)) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-12">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80" />
        <div className="grid gap-4 pt-4 sm:grid-cols-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      </div>
    );
  }

  if (session && allowedRoles && !allowedRoles.includes(userRole)) {
    return null;
  }

  if (requireApprovedSeller && (userRole !== "seller" || user?.sellerStatus !== "approved")) {
    const isRejected = user?.sellerStatus === "rejected";
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-primary">
            {isRejected ? <ShieldAlert className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
          </span>
          <h1 className="text-xl font-bold text-foreground">
            {isRejected ? "Seller Application Rejected" : "Seller Account Pending Approval"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {isRejected
              ? "Your seller application was not approved. Review the reason and submit a new application with updated details."
              : "Your seller account is currently awaiting admin approval. You can browse and buy items, but listing creation is unlocked once approved."}
          </p>
          <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            Application status:
            <Badge variant={isRejected ? "destructive" : "secondary"} className="capitalize">
              {user?.sellerStatus ?? "pending"}
            </Badge>
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard/user/become-seller">
              <Button>{isRejected ? "Review & Re-apply" : "View Application Status"}</Button>
            </Link>
            <Link href="/dashboard/user/wishlist">
              <Button variant="outline">My Wishlist</Button>
            </Link>
            <Link href="/">
              <Button variant="outline">Back to Home</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
