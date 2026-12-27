"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ShoppingCart, Star, Wallet } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { formatCurrency } from "@/components/dashboard/OrdersListView";
import { StatCard } from "@/components/dashboard/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface UserAnalyticsData {
  totalOrders: number;
  totalAmountSpent: number;
  wishlistCount: number;
  recentOrders: Array<{
    _id: string;
    amount: number;
    status: string;
    paymentStatus: string;
    listingId?: { title?: string } | null;
  }>;
  recentReviews: Array<{
    _id: string;
    rating: number;
    comment: string;
    listingId?: { title?: string } | null;
  }>;
}

function UserOverviewContent() {
  const [data, setData] = useState<UserAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await apiRequest<UserAnalyticsData>("/api/analytics/user");
        if (active) setData(res.data ?? null);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load your dashboard");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <DashboardShell
      role="user"
      title="Buyer Dashboard"
      subtitle="Track your orders, spending, wishlist, and submitted reviews."
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total Orders Placed"
              value={data?.totalOrders ?? 0}
              icon={ShoppingCart}
            />
            <StatCard
              label="Total Amount Spent"
              value={formatCurrency(data?.totalAmountSpent ?? 0)}
              icon={Wallet}
            />
            <Link href="/dashboard/user/wishlist" className="block transition-opacity hover:opacity-90">
              <StatCard
                label="Wishlist Count"
                value={data?.wishlistCount ?? 0}
                icon={Heart}
                hint="View saved listings"
              />
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Recent Orders */}
            <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">Recent Orders</h2>
                <Link href="/dashboard/user/orders">
                  <Button variant="ghost" size="sm">
                    View All
                  </Button>
                </Link>
              </div>
              {!data?.recentOrders?.length ? (
                <p className="text-sm text-muted-foreground">No orders placed yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.recentOrders.map((order) => (
                    <Link
                      key={order._id}
                      href={`/dashboard/user/orders/${order._id}`}
                      className="flex items-center justify-between rounded-lg border border-border/70 p-3 hover:bg-muted/40"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {order.listingId?.title ?? "Listing"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatCurrency(order.amount)}
                        </p>
                      </div>
                      <Badge variant="outline" className="capitalize">
                        {order.status}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Reviews */}
            <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">Recent Reviews</h2>
                <Link href="/dashboard/user/reviews">
                  <Button variant="ghost" size="sm">
                    View All
                  </Button>
                </Link>
              </div>
              {!data?.recentReviews?.length ? (
                <p className="text-sm text-muted-foreground">No reviews submitted yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.recentReviews.map((review) => (
                    <div
                      key={review._id}
                      className="rounded-lg border border-border/70 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <p className="truncate text-sm font-medium text-foreground">
                          {review.listingId?.title ?? "Item"}
                        </p>
                        <span className="flex items-center gap-1 text-xs font-semibold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {review.rating}/5
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {review.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function UserDashboardPage() {
  return (
    <AuthGuard allowedRoles={["user"]}>
      <UserOverviewContent />
    </AuthGuard>
  );
}
