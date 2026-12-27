"use client";

import { useEffect, useState } from "react";
import { Star, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface AdminReview {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
  reviewerId?: { name?: string; email?: string } | null;
  sellerId?: { name?: string; businessName?: string } | null;
  listingId?: { title?: string } | null;
}

function ManageReviewsContent() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; listingTitle: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadReviews = async () => {
    try {
      const res = await apiRequest<AdminReview[]>("/api/admin/reviews");
      setReviews(res.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load reviews");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReviews();
  }, []);

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/reviews/${id}`, { method: "DELETE" });
      toast.success("Review removed");
      setDeleteTarget(null);
      void loadReviews();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove review");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Manage Reviews"
      subtitle="View all platform reviews and remove abusive or fraudulent reviews."
    >
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-3/4" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <Star className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">No reviews yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            No reviews have been submitted on the platform.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Listing</th>
                  <th className="px-4 py-3">Reviewer</th>
                  <th className="px-4 py-3">Seller</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Comment</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {reviews.map((review) => (
                  <tr key={review._id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium text-foreground truncate max-w-xs">
                      {review.listingId?.title ?? "Deleted Listing"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {review.reviewerId?.name || review.reviewerId?.email || "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {review.sellerId?.businessName || review.sellerId?.name || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 text-amber-600">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-3.5 w-3.5 ${n <= review.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`}
                          />
                        ))}
                        <span className="ml-1 text-xs font-semibold text-foreground">
                          {review.rating}/5
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground truncate max-w-xs">
                      {review.comment}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setDeleteTarget({ id: review._id, listingTitle: review.listingId?.title ?? "Listing" });
                        }}
                        className="gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Remove Review for "${deleteTarget.listingTitle}"` : ""}
        description={
          deleteTarget
            ? "This will permanently delete the review. This action cannot be undone."
            : ""
        }
        confirmLabel="Remove Review"
        loading={deleting}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardShell>
  );
}

export default function ManageReviewsPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <ManageReviewsContent />
    </AuthGuard>
  );
}
