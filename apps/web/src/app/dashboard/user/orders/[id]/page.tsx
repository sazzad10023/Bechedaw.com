"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle, Download, Star, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import {
  downloadReceipt,
  formatCurrency,
  type BuyerOrderItem,
} from "@/components/dashboard/OrdersListView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";
import { useSession } from "@/lib/auth-client";
import type { UserRole } from "@/types";

interface OrderDetail extends BuyerOrderItem {
  statusHistory?: Array<{ status: string; changedAt: string }>;
  sellerId?: {
    name?: string;
    email?: string;
    businessName?: string;
    phone?: string;
  } | null;
  listingId?: {
    _id: string;
    title: string;
    description?: string;
    images?: string[];
    condition?: string;
    location?: string;
  } | null;
  review?: {
    rating: number;
    comment: string;
  } | null;
}

function OrderDetailsContent() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const { data: session } = useSession();
  const shellRole: UserRole =
    (session?.user as { role?: UserRole } | undefined)?.role === "seller" ? "seller" : "user";

  const loadOrder = useCallback(async () => {
    try {
      const res = await apiRequest<OrderDetail>(`/api/orders/${params.id}`);
      setOrder(res.data ?? null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load order details");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const handleMarkDelivered = async () => {
    if (!order) return;
    try {
      await apiRequest(`/api/orders/${order._id}/deliver`, { method: "PATCH" });
      toast.success("Order marked as delivered!");
      await loadOrder();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update order");
    }
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      await apiRequest(`/api/orders/${order._id}/cancel`, { method: "PATCH" });
      toast.success("Order cancelled");
      setCancelOpen(false);
      await loadOrder();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  const handleLeaveReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSubmitting(true);
    try {
      await apiRequest("/api/reviews", {
        method: "POST",
        body: JSON.stringify({ orderId: order._id, rating, comment: comment.trim() }),
      });
      toast.success("Review submitted!");
      await loadOrder();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell role={shellRole} title="Order Details" subtitle={`Order #${params.id.slice(-8)}`}>
      <Link href={shellRole === "seller" ? "/dashboard/seller/purchases" : "/dashboard/user/orders"} className="mb-5 inline-flex">
        <Button variant="ghost" size="sm" className="gap-1.5">
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Button>
      </Link>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : !order ? (
        <p className="text-sm text-muted-foreground">Order not found.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            {/* Listing & Amount */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    {order.listingId?.title ?? "Listing"}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {order.listingId?.description}
                  </p>
                </div>
                <p className="text-xl font-bold text-primary">{formatCurrency(order.amount)}</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Badge variant={order.paymentStatus === "paid" ? "default" : "secondary"}>
                  Payment: {order.paymentStatus}
                </Badge>
                <Badge variant="outline" className="capitalize">
                  Status: {order.status}
                </Badge>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                {order.status === "shipped" && (
                  <Button onClick={handleMarkDelivered} className="gap-1.5">
                    <CheckCircle className="h-4 w-4" />
                    Mark as Delivered
                  </Button>
                )}
                {order.status === "pending" && order.paymentStatus !== "paid" && (
                  <Button
                    variant="outline"
                    onClick={() => setCancelOpen(true)}
                    className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <XCircle className="h-4 w-4" />
                    Cancel Order
                  </Button>
                )}
                {order.paymentStatus === "paid" && (
                  <Button
                    variant="outline"
                    onClick={() => downloadReceipt(order, session?.user?.name)}
                    className="gap-1.5"
                  >
                    <Download className="h-4 w-4" />
                    Download Receipt
                  </Button>
                )}
              </div>
            </div>

            {/* Order Timeline */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <h3 className="mb-4 text-base font-semibold text-foreground">Order Timeline</h3>
              <ol className="space-y-3 border-l-2 border-primary/30 pl-4">
                {(order.statusHistory ?? [{ status: order.status, changedAt: order.createdAt }]).map(
                  (entry, idx) => (
                    <li key={idx} className="text-sm">
                      <span className="font-semibold capitalize text-foreground">
                        {entry.status}
                      </span>{" "}
                      <span className="text-xs text-muted-foreground">
                        — {new Date(entry.changedAt).toLocaleString()}
                      </span>
                    </li>
                  )
                )}
              </ol>
            </div>

            {/* Review Section */}
            {order.status === "delivered" && (
              <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
                <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-foreground">
                  <Star className="h-4 w-4 text-amber-500" />
                  Seller Review
                </h3>
                {order.hasReview && order.review ? (
                  <div>
                    <p className="text-sm font-semibold">Rating: {order.review.rating}/5</p>
                    <p className="mt-1 text-sm text-muted-foreground">{order.review.comment}</p>
                  </div>
                ) : (
                  <form onSubmit={handleLeaveReview} className="space-y-3">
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
                    <textarea
                      required
                      minLength={5}
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Leave a review for this delivered order..."
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                    <Button type="submit" disabled={submitting}>
                      {submitting ? "Submitting..." : "Leave a Review"}
                    </Button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Seller & Shipping Info */}
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <h3 className="mb-3 text-base font-semibold text-foreground">Seller Information</h3>
              <p className="text-sm font-medium text-foreground">
                {order.sellerId?.businessName || order.sellerId?.name || "Verified Seller"}
              </p>
              {order.sellerId?.email && (
                <p className="mt-1 text-xs text-muted-foreground">{order.sellerId.email}</p>
              )}
              {order.sellerId?.phone && (
                <p className="mt-1 text-xs text-muted-foreground">{order.sellerId.phone}</p>
              )}
            </div>

            <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
              <h3 className="mb-2 text-base font-semibold text-foreground">Shipping Address</h3>
              <p className="text-sm text-muted-foreground">{order.shippingAddress}</p>
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={cancelOpen}
        title="Cancel this order?"
        description={
          order
            ? `Order #${order._id.slice(-8)} (${order.listingId?.title ?? "item"}) will be cancelled. This cannot be undone.`
            : ""
        }
        confirmLabel="Cancel Order"
        loading={cancelling}
        onConfirm={() => void handleCancelOrder()}
        onCancel={() => setCancelOpen(false)}
      />
    </DashboardShell>
  );
}

export default function OrderDetailsPage() {
  return (
    <AuthGuard allowedRoles={["user", "seller"]}>
      <OrderDetailsContent />
    </AuthGuard>
  );
}
