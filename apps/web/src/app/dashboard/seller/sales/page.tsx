"use client";

import { useEffect, useState } from "react";
import { CheckCircle, PackageOpen, Truck } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { formatCurrency } from "@/components/dashboard/OrdersListView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface SellerSaleItem {
  _id: string;
  amount: number;
  status: string;
  paymentStatus: string;
  shippingAddress: string;
  listingId?: { title?: string } | null;
  buyerId?: { name?: string; email?: string; phone?: string } | null;
}

function SellerSalesContent() {
  const [sales, setSales] = useState<SellerSaleItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSales = async () => {
    try {
      const res = await apiRequest<SellerSaleItem[]>("/api/orders/seller-sales");
      setSales(res.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load sales");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSales();
  }, []);

  const handleUpdateOrder = async (orderId: string, action: "ship" | "deliver") => {
    try {
      await apiRequest(`/api/orders/${orderId}/${action}`, { method: "PATCH" });
      toast.success(action === "ship" ? "Order marked as shipped!" : "Order marked as delivered!");
      await loadSales();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update order");
    }
  };

  return (
    <DashboardShell
      role="seller"
      title="My Sales"
      subtitle="Fulfill orders received for your listings."
    >
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : sales.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <PackageOpen className="mx-auto mb-3 h-10 w-10 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">No sales orders yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Orders placed by buyers for your listings will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sales.map((order) => (
                <tr key={order._id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {order.listingId?.title ?? "Listing"}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{order.buyerId?.name ?? "Buyer"}</p>
                    <p className="text-xs text-muted-foreground">{order.buyerId?.email}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatCurrency(order.amount)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={order.paymentStatus === "paid" ? "default" : "secondary"}>
                      {order.paymentStatus}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="capitalize">
                      {order.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {order.status === "confirmed" && (
                        <Button
                          size="sm"
                          onClick={() => handleUpdateOrder(order._id, "ship")}
                          className="gap-1"
                        >
                          <Truck className="h-3.5 w-3.5" />
                          Mark Shipped
                        </Button>
                      )}
                      {order.status === "shipped" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdateOrder(order._id, "deliver")}
                          className="gap-1"
                        >
                          <CheckCircle className="h-3.5 w-3.5" />
                          Mark Delivered
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}

export default function SellerSalesPage() {
  return (
    <AuthGuard allowedRoles={["seller"]} requireApprovedSeller>
      <SellerSalesContent />
    </AuthGuard>
  );
}
