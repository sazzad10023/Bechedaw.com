"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Package, RotateCcw, ShoppingBag, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getOrdersHref } from "@/constants/navigation";
import { useSession } from "@/lib/auth-client";
import type { UserRole } from "@/types";

function PaymentFailContent() {
  const searchParams = useSearchParams();
  // Stripe cancel URLs may carry the listing/order so we can offer a direct retry.
  const listingId = searchParams.get("listingId");
  const { data: session } = useSession();
  const role = ((session?.user as { role?: UserRole } | undefined)?.role ?? "user") as UserRole;

  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <XCircle className="h-9 w-9" />
      </span>
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Payment cancelled</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
        No money was charged. Your order stays unpaid until checkout is completed, and the item
        remains available to other buyers — so don&apos;t wait too long if you still want it.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {listingId ? (
          <Link href={`/checkout/${listingId}`}>
            <Button size="lg" className="gap-2 rounded-xl">
              <RotateCcw className="h-5 w-5" />
              Retry Checkout
            </Button>
          </Link>
        ) : (
          <Link href={getOrdersHref(role)}>
            <Button size="lg" className="gap-2 rounded-xl">
              <Package className="h-5 w-5" />
              View My Orders
            </Button>
          </Link>
        )}
        <Link href="/listings">
          <Button size="lg" variant="outline" className="gap-2 rounded-xl bg-card">
            <ShoppingBag className="h-5 w-5" />
            Browse Listings
          </Button>
        </Link>
      </div>
      <p className="mt-6 text-xs text-muted-foreground">
        Having trouble paying?{" "}
        <Link href="/contact" className="font-medium text-primary hover:underline">
          Contact support
        </Link>{" "}
        and we&apos;ll help you complete your order.
      </p>
    </main>
  );
}

export default function PaymentFailPage() {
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
      <PaymentFailContent />
    </Suspense>
  );
}
