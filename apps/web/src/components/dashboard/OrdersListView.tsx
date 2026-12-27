"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle, Download, Eye, PackageOpen, Star, XCircle } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

export interface BuyerOrderItem {
  _id: string;
  amount: number;
  status: string;
  paymentStatus: string;
  shippingAddress: string;
  hasReview?: boolean;
  createdAt: string;
  listingId?: {
    _id: string;
    title: string;
    images?: string[];
  } | null;
  sellerId?: {
    name?: string;
    businessName?: string;
  } | null;
  buyerId?: {
    name?: string;
    email?: string;
  } | null;
}

export const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amount);

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Opens a printable receipt in a new window (browser print / save-as-PDF).
 * Falls back to a plain-text download if the popup is blocked.
 */
export const downloadReceipt = (order: BuyerOrderItem, buyerName?: string) => {
  const seller = order.sellerId?.businessName || order.sellerId?.name || "Verified Seller";
  const buyer = buyerName || order.buyerId?.name || order.buyerId?.email || "Buyer";
  const rows: Array<[string, string]> = [
    ["Order ID", order._id],
    ["Date", new Date(order.createdAt).toLocaleString()],
    ["Item", order.listingId?.title ?? "Marketplace Item"],
    ["Buyer", buyer],
    ["Seller", seller],
    ["Amount Paid", formatCurrency(order.amount)],
    ["Payment Status", order.paymentStatus.toUpperCase()],
    ["Order Status", order.status.toUpperCase()],
    ["Shipping Address", order.shippingAddress],
  ];

  const printWindow = window.open("", "_blank", "width=720,height=900");
  if (!printWindow) {
    const lines = [
      "BECHEDAW.COM PAYMENT RECEIPT",
      "============================",
      ...rows.map(([label, value]) => `${label}: ${value}`),
    ].join("\n");
    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bechedaw-receipt-${order._id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  printWindow.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Bechedaw.com Receipt - ${escapeHtml(order._id)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #111827; margin: 40px; }
  h1 { font-size: 22px; margin: 0; } h1 span { color: #0f766e; }
  .subtitle { color: #6b7280; font-size: 13px; margin: 4px 0 24px; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  td.label { width: 200px; font-weight: 600; color: #374151; background: #f9fafb; }
  .total td { font-size: 16px; font-weight: 700; border-top: 2px solid #0f766e; }
  .footer { margin-top: 28px; font-size: 12px; color: #6b7280; }
  @media print { body { margin: 16px; } }
</style>
</head>
<body>
  <h1>Bechedaw<span>.com</span> Payment Receipt</h1>
  <p class="subtitle">Community buy-and-sell marketplace</p>
  <table>
    ${rows
      .map(
        ([label, value]) =>
          `<tr${label === "Amount Paid" ? ' class="total"' : ""}><td class="label">${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`
      )
      .join("")}
  </table>
  <p class="footer">Thank you for shopping on Bechedaw.com. Keep this receipt for your records.</p>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`);
  printWindow.document.close();
};

export function OrdersListView() {
  const [orders, setOrders] = useState<BuyerOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewingOrder, setReviewingOrder] = useState<BuyerOrderItem | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<BuyerOrderItem | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrders = async () => {
    try {
      const res = await apiRequest<BuyerOrderItem[]>("/api/orders/my-orders");
      setOrders(res.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const handleMarkDelivered = async (orderId: string) => {
    try {
      await apiRequest(`/api/orders/${orderId}/deliver`, { method: "PATCH" });
      toast.success("Order marked as delivered!");
      await loadOrders();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update order");
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiRequest(`/api/orders/${cancelTarget._id}/cancel`, { method: "PATCH" });
      toast.success("Order cancelled");
      setCancelTarget(null);
      await loadOrders();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewingOrder) return;
    setSubmittingReview(true);
    try {
      await apiRequest("/api/reviews", {
        method: "POST",
        body: JSON.stringify({
          orderId: reviewingOrder._id,
          rating,
          comment: comment.trim(),
        }),
      });
      toast.success("Review submitted!");
      setReviewingOrder(null);
      setComment("");
      setRating(5);
      await loadOrders();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
        <PackageOpen className="mb-3 h-10 w-10 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">No orders placed yet</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Explore approved listings and place your first order safely online.
        </p>
        <Link href="/listings" className="mt-4">
          <Button>Browse Listings</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Order ID</th>
              <th className="px-4 py-3">Listing</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Order Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.map((order) => (
              <tr key={order._id} className="hover:bg-muted/30">
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                  #{order._id.slice(-8)}
                </td>
                <td className="px-4 py-3 font-medium text-foreground">
                  {order.listingId?.title ?? "Deleted Listing"}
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
                  <div className="flex flex-wrap justify-end gap-2">
                    <Link href={`/dashboard/user/orders/${order._id}`}>
                      <Button size="sm" variant="outline" className="gap-1">
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Button>
                    </Link>

                    {order.paymentStatus === "paid" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => downloadReceipt(order)}
                        className="gap-1"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Receipt
                      </Button>
                    )}

                    {order.status === "pending" && order.paymentStatus !== "paid" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setCancelTarget(order)}
                        className="gap-1 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Order
                      </Button>
                    )}

                    {order.status === "shipped" && (
                      <Button
                        size="sm"
                        onClick={() => handleMarkDelivered(order._id)}
                        className="gap-1"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        Mark Delivered
                      </Button>
                    )}

                    {order.status === "delivered" && !order.hasReview && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setReviewingOrder(order)}
                        className="gap-1"
                      >
                        <Star className="h-3.5 w-3.5" />
                        Review
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={cancelTarget !== null}
        title="Cancel this order?"
        description={
          cancelTarget
            ? `Order #${cancelTarget._id.slice(-8)} (${cancelTarget.listingId?.title ?? "item"}) will be cancelled. This cannot be undone.`
            : ""
        }
        confirmLabel="Cancel Order"
        loading={cancelling}
        onConfirm={() => void handleCancelOrder()}
        onCancel={() => setCancelTarget(null)}
      />

      {reviewingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl">
            <h3 className="text-lg font-bold text-foreground">
              Review: {reviewingOrder.listingId?.title}
            </h3>
            <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Rating (1-5)</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Star{n > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Comment</label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your experience with the item and seller..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setReviewingOrder(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submittingReview}>
                  {submittingReview ? "Submitting..." : "Submit Review"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
