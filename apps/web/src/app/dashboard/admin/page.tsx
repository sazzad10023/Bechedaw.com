"use client";

import { useEffect, useState } from "react";
import { Package, ShoppingBag, Store, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { formatCurrency } from "@/components/dashboard/OrdersListView";
import { StatCard } from "@/components/dashboard/StatCard";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface AdminAnalyticsData {
  totalUsers: number;
  totalSellers: number;
  listings: {
    total: number;
    active: number;
    pending: number;
    sold: number;
  };
  totalOrders: number;
  totalRevenue: number;
  monthlyListings: Array<{ month: string; count: number }>;
  monthlyOrders: Array<{ month: string; orders: number; revenue: number }>;
  // Optional: rendered only if the analytics API provides it.
  popularCategories?: Array<{
    category?: string;
    name?: string;
    count?: number;
    listings?: number;
  }>;
}

function AdminOverviewContent() {
  const [data, setData] = useState<AdminAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiRequest<AdminAnalyticsData>("/api/analytics/admin");
        setData(res.data ?? null);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load admin analytics");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const maxListingCount = Math.max(1, ...(data?.monthlyListings.map((m) => m.count) ?? [1]));
  const maxOrderCount = Math.max(1, ...(data?.monthlyOrders.map((m) => m.orders) ?? [1]));

  // The API folds rejected listings into `total` only, so derive that slice.
  const listingDistribution = data
    ? [
        { label: "Active", count: data.listings.active, barClass: "bg-primary" },
        { label: "Pending", count: data.listings.pending, barClass: "bg-amber-500" },
        { label: "Sold", count: data.listings.sold, barClass: "bg-violet-600" },
        {
          label: "Rejected",
          count: Math.max(
            0,
            data.listings.total - data.listings.active - data.listings.pending - data.listings.sold
          ),
          barClass: "bg-destructive",
        },
      ]
    : [];
  const maxDistributionCount = Math.max(1, ...listingDistribution.map((item) => item.count));

  const popularCategories = (data?.popularCategories ?? [])
    .map((item) => ({
      label: item.category ?? item.name ?? "Category",
      count: item.count ?? item.listings ?? 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
  const maxCategoryCount = Math.max(1, ...popularCategories.map((item) => item.count));

  return (
    <DashboardShell
      role="admin"
      title="Admin Dashboard"
      subtitle="Platform-wide analytics, moderation, and marketplace operations."
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          <div className="flex flex-wrap gap-2">
            <Badge variant="default">Active Listings: {data?.listings.active ?? 0}</Badge>
            <Badge variant="secondary">Pending Listings: {data?.listings.pending ?? 0}</Badge>
            <Badge variant="outline">Sold Listings: {data?.listings.sold ?? 0}</Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Total Users" value={data?.totalUsers ?? 0} icon={Users} />
            <StatCard
              label="Total Sellers"
              value={data?.totalSellers ?? 0}
              icon={Store}
              hint="Pending + Approved"
            />
            <StatCard
              label="Total Listings"
              value={data?.listings.total ?? 0}
              icon={Package}
              hint={`${data?.listings.active ?? 0} active • ${data?.listings.pending ?? 0} pending • ${data?.listings.sold ?? 0} sold`}
            />
            <StatCard label="Total Orders" value={data?.totalOrders ?? 0} icon={ShoppingBag} />
            <StatCard
              label="Total Revenue"
              value={formatCurrency(data?.totalRevenue ?? 0)}
              icon={Wallet}
            />
          </div>

          {/* Monthly Trends */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <h2 className="mb-4 text-base font-semibold text-foreground">
                Monthly Listing Trends
              </h2>
              {!data?.monthlyListings?.length ? (
                <p className="text-sm text-muted-foreground">No listing trend data yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.monthlyListings.map((item) => (
                    <div key={item.month} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-foreground">{item.month}</span>
                        <span className="text-muted-foreground">{item.count} listings</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${(item.count / maxListingCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <h2 className="mb-4 text-base font-semibold text-foreground">
                Monthly Order &amp; Revenue Trends
              </h2>
              {!data?.monthlyOrders?.length ? (
                <p className="text-sm text-muted-foreground">No order trend data yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.monthlyOrders.map((item) => (
                    <div key={item.month} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-foreground">{item.month}</span>
                        <span className="text-muted-foreground">
                          {item.orders} orders • {formatCurrency(item.revenue)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-violet-600"
                          style={{ width: `${(item.orders / maxOrderCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Listing Status Distribution + Popular Categories */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <h2 className="mb-4 text-base font-semibold text-foreground">
                Listing Status Distribution
              </h2>
              {!data?.listings.total ? (
                <p className="text-sm text-muted-foreground">No listings yet.</p>
              ) : (
                <div className="space-y-3">
                  {listingDistribution.map((item) => (
                    <div key={item.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-foreground">{item.label}</span>
                        <span className="text-muted-foreground">
                          {item.count} listings (
                          {Math.round((item.count / data.listings.total) * 100)}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${item.barClass}`}
                          style={{ width: `${(item.count / maxDistributionCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <h2 className="mb-4 text-base font-semibold text-foreground">Popular Categories</h2>
              {popularCategories.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Category breakdown is not available from analytics yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {popularCategories.map((item) => (
                    <div key={item.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium capitalize text-foreground">{item.label}</span>
                        <span className="text-muted-foreground">{item.count} listings</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-violet-600"
                          style={{ width: `${(item.count / maxCategoryCount) * 100}%` }}
                        />
                      </div>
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

export default function AdminDashboardPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <AdminOverviewContent />
    </AuthGuard>
  );
}
