"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, ShoppingBag, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { formatCurrency } from "@/components/dashboard/OrdersListView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface AdminOrder {
  _id: string;
  amount: number;
  status: string;
  paymentStatus: string;
  shippingAddress: string;
  createdAt: string;
  buyerId?: { name?: string; email?: string } | null;
  sellerId?: { name?: string; email?: string; businessName?: string } | null;
  listingId?: { title?: string } | null;
}

function ManageOrdersContent() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [refundTarget, setRefundTarget] = useState<{ id: string } | null>(null);
  const [refunding, setRefunding] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AdminOrder[]>(
        `/api/admin/orders?q=${encodeURIComponent(search)}&status=${encodeURIComponent(statusFilter)}&paymentStatus=${encodeURIComponent(paymentFilter)}&date=${encodeURIComponent(dateFilter)}`
      );
      setOrders(res.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, paymentFilter, dateFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleRefund = async (id: string) => {
    setRefunding(true);
    try {
      await apiRequest(`/api/admin/orders/${id}/refund`, { method: "PATCH" });
      toast.success("Order refunded");
      setRefundTarget(null);
      void loadOrders();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to process refund");
    } finally {
      setRefunding(false);
    }
  };

  const statusVariant = (status: string) => {
    switch (status) {
      case "pending": return "secondary";
      case "confirmed": return "default";
      case "shipped": return "default";
      case "delivered": return "default";
      case "cancelled": return "destructive";
      case "refunded": return "destructive";
      default: return "outline";
    }
  };

  const paymentVariant = (status: string) => {
    switch (status) {
      case "paid": return "default";
      case "unpaid": return "secondary";
      case "failed": return "destructive";
      case "refunded": return "destructive";
      default: return "outline";
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Manage Orders"
      subtitle="View all platform orders, search, filter by status/payment/date, and process refunds."
    >
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="flex w-full sm:w-auto items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search order ID, buyer, or seller..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
            <option value="refunded">Refunded</option>
          </select>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">All Payment</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-9 w-40 rounded-md border border-input bg-background px-3 text-sm"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSearch("");
              setStatusFilter("");
              setPaymentFilter("");
              setDateFilter("");
              void loadOrders();
            }}
            className="gap-1"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reset
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">No orders found</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            No orders match your filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Listing</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3">Seller</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Order Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.map((order) => (
                <tr key={order._id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    #{order._id.slice(-8)}
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground truncate max-w-xs">
                    {order.listingId?.title ?? "Deleted Listing"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {order.buyerId?.name || order.buyerId?.email || "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {order.sellerId?.businessName || order.sellerId?.name || "—"}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatCurrency(order.amount)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={paymentVariant(order.paymentStatus)} className="capitalize">
                      {order.paymentStatus}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant(order.status)} className="capitalize">
                      {order.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {order.paymentStatus === "paid" && order.status !== "refunded" && order.status !== "cancelled" ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => setRefundTarget({ id: order._id })}
                          className="gap-1"
                        >
                          Refund
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(refundTarget)}
        title={refundTarget ? `Refund Order #${refundTarget.id.slice(-8)}` : ""}
        description={
          refundTarget
            ? "This will mark the order as refunded and update any associated payment records. This action cannot be undone."
            : ""
        }
        confirmLabel="Process Refund"
        loading={refunding}
        onConfirm={() => refundTarget && handleRefund(refundTarget.id)}
        onCancel={() => setRefundTarget(null)}
      />
    </DashboardShell>
  );
}

export default function ManageOrdersPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <ManageOrdersContent />
    </AuthGuard>
  );
}
