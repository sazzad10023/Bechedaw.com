"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Package, PlusCircle, ShoppingBag, Truck, Wallet } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { formatCurrency } from "@/components/dashboard/OrdersListView";
import { StatCard } from "@/components/dashboard/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface SellerAnalyticsData {
  listings: {
    total: number;
    active: number;
    pending: number;
    sold: number;
  };
  totalOrdersReceived: number;
  totalSalesRevenue: number;
  pendingShipments: number;
  recentOrders: Array<{
    _id: string;
    amount: number;
    status: string;
    paymentStatus: string;
    listingId?: { title?: string } | null;
    buyerId?: { name?: string } | null;
  }>;
}

function SellerOverviewContent() {
  const [data, setData] = useState<SellerAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiRequest<SellerAnalyticsData>("/api/analytics/seller");
        setData(res.data ?? null);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load seller analytics");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  return (
    <DashboardShell
      role="seller"
      title="Seller Dashboard"
      subtitle="Monitor your listings, incoming orders, shipments, and sales revenue."
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="default">Active: {data?.listings.active ?? 0}</Badge>
              <Badge variant="secondary">Pending: {data?.listings.pending ?? 0}</Badge>
              <Badge variant="outline">Sold: {data?.listings.sold ?? 0}</Badge>
            </div>
            <Link href="/dashboard/seller/listings/create">
              <Button className="gap-2">
                <PlusCircle className="h-4 w-4" />
                Create Listing
              </Button>
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Listings"
              value={data?.listings.total ?? 0}
              icon={Package}
              hint={`${data?.listings.active ?? 0} active • ${data?.listings.pending ?? 0} pending • ${data?.listings.sold ?? 0} sold`}
            />
            <StatCard
              label="Total Orders Received"
              value={data?.totalOrdersReceived ?? 0}
              icon={ShoppingBag}
            />
            <StatCard
              label="Total Sales Revenue"
              value={formatCurrency(data?.totalSalesRevenue ?? 0)}
              icon={Wallet}
            />
            <StatCard
              label="Pending Shipments"
              value={data?.pendingShipments ?? 0}
              icon={Truck}
            />
          </div>

          <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">Recent Orders</h2>
              <Link href="/dashboard/seller/sales">
                <Button variant="ghost" size="sm">
                  View All Sales
                </Button>
              </Link>
            </div>
            {!data?.recentOrders?.length ? (
              <p className="text-sm text-muted-foreground">No orders received yet.</p>
            ) : (
              <div className="space-y-3">
                {data.recentOrders.map((order) => (
                  <div
                    key={order._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 p-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {order.listingId?.title ?? "Listing"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Buyer: {order.buyerId?.name ?? "Customer"} • {formatCurrency(order.amount)}
                      </p>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {order.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardShell>
  );
}

export default function SellerDashboardPage() {
  return (
    <AuthGuard allowedRoles={["seller"]} requireApprovedSeller>
      <SellerOverviewContent />
    </AuthGuard>
  );
}
