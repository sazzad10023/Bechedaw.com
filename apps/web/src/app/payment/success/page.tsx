"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2, Package, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getOrdersHref } from "@/constants/navigation";
import { apiRequest } from "@/lib/api-client";
import { useSession } from "@/lib/auth-client";
import { formatPrice } from "@/lib/marketplace";
import type { Order, UserRole } from "@/types";

type VerifyState = "verifying" | "success" | "error" | "missing-session";

interface VerifyResult {
  order?: Order;
  paymentStatus?: string;
  status?: string;
  amount?: number;
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? searchParams.get("sessionId");
  const { data: session } = useSession();
  const role = ((session?.user as { role?: UserRole } | undefined)?.role ?? "user") as UserRole;
  const ordersHref = getOrdersHref(role);

  const [state, setState] = useState<VerifyState>(sessionId ? "verifying" : "missing-session");
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!sessionId) {
      setState("missing-session");
      return;
    }
    let active = true;
    setState("verifying");
    setError(null);
    apiRequest<VerifyResult>(`/api/payments/verify/${encodeURIComponent(sessionId)}`)
      .then((res) => {
        if (!active) return;
        setResult(res.data ?? {});
        setState("success");
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Payment verification failed.");
        setState("error");
      });
    return () => {
      active = false;
    };
  }, [sessionId, reloadKey]);

  const order = result?.order;
  const amount = order?.amount ?? order?.totalAmount ?? result?.amount;

  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6">
      {state === "verifying" && (
        <>
          <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-primary">
            <Loader2 className="h-8 w-8 animate-spin" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Verifying your payment…</h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Please don&apos;t close this page. We&apos;re confirming your Stripe payment with our
            server.
          </p>
          <Skeleton className="mt-8 h-24 w-full max-w-md rounded-2xl" />
        </>
      )}

      {state === "success" && (
        <>
          <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Payment successful!</h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
            Thank you for shopping on Bechedaw.com. Your payment has been verified and your order
            is confirmed — the seller will arrange delivery to your shipping address.
          </p>
          {(order?._id || typeof amount === "number") && (
            <dl className="mt-8 w-full max-w-md space-y-2.5 rounded-2xl border border-border bg-card p-5 text-left text-sm shadow-xs">
              {order?._id && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Order ID</dt>
                  <dd className="truncate font-mono text-xs font-medium text-foreground">{order._id}</dd>
                </div>
              )}
              {typeof amount === "number" && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Amount paid</dt>
                  <dd className="font-bold text-primary">{formatPrice(amount)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Payment status</dt>
                <dd className="font-medium capitalize text-foreground">
                  {order?.paymentStatus ?? result?.paymentStatus ?? "Paid"}
                </dd>
              </div>
              {(order?.status ?? result?.status) && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Order status</dt>
                  <dd className="font-medium capitalize text-foreground">
                    {order?.status ?? result?.status}
                  </dd>
                </div>
              )}
            </dl>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href={ordersHref}>
              <Button size="lg" className="gap-2 rounded-xl">
                <Package className="h-5 w-5" />
                View My Orders
              </Button>
            </Link>
            <Link href="/listings">
              <Button size="lg" variant="outline" className="rounded-xl bg-card">
                Continue Shopping
              </Button>
            </Link>
          </div>
        </>
      )}

      {state === "error" && (
        <>
          <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="h-8 w-8" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            We couldn&apos;t verify this payment
          </h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {error} If money left your account, don&apos;t pay again — check My Orders first, or
            contact support with your payment reference.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={() => setReloadKey((k) => k + 1)} className="gap-2 rounded-xl">
              <RotateCcw className="h-5 w-5" />
              Verify again
            </Button>
            <Link href={ordersHref}>
              <Button size="lg" variant="outline" className="rounded-xl bg-card">
                View My Orders
              </Button>
            </Link>
          </div>
        </>
      )}

      {state === "missing-session" && (
        <>
          <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-primary">
            <Package className="h-8 w-8" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">No payment session found</h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            This page expects a Stripe session reference. If you just paid, open My Orders to see
            your confirmed order.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href={ordersHref}>
              <Button size="lg" className="rounded-xl">
                View My Orders
              </Button>
            </Link>
            <Link href="/listings">
              <Button size="lg" variant="outline" className="rounded-xl bg-card">
                Browse Listings
              </Button>
            </Link>
          </div>
        </>
      )}
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center">
          <Skeleton className="h-16 w-16 rounded-full" />
          <Skeleton className="mt-5 h-8 w-64" />
          <Skeleton className="mt-3 h-5 w-80 max-w-full" />
        </main>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
